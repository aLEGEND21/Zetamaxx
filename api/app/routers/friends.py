import re

from fastapi import APIRouter, Depends, Query, Response
from pydantic import BaseModel, Field
from sqlalchemy import case, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.exc import StaleDataError

from app.auth import require_user
from app.db import get_session
from app.errors import APIError, not_found
from app.models import Friendship, Game, User, utcnow
from app.routers.games import PAGE_SIZE, page_query, to_page
from app.schemas.game import GamePage
from app.schemas.user import UserBrief
from app.services.visibility import friendship_between

router = APIRouter(prefix="/api/friends", tags=["friends"])


# How many players a search returns: enough to pick from as the name is typed.
SEARCH_LIMIT = 8


class FriendRequestIn(BaseModel):
    # Far longer than any username, and plain characters only: nothing else can name a player.
    username: str = Field(min_length=1, max_length=40, pattern=r"^[\x20-\x7e]+$")


def _friend_ids(user_id: str):
    """Subquery: ids of everyone `user_id` is friends with (accepted, either direction)."""
    other = case((Friendship.requester_id == user_id, Friendship.addressee_id), else_=Friendship.requester_id)
    return select(other).where(
        or_(Friendship.requester_id == user_id, Friendship.addressee_id == user_id),
        Friendship.status == "accepted",
    )


async def _user_by_name(session: AsyncSession, username: str) -> User:
    user = (await session.execute(select(User).where(User.username == username.strip()))).scalar_one_or_none()
    if user is None:
        raise not_found(f"No player named '{username.strip()}'")
    return user


async def _between(session: AsyncSession, a_id: str, b_id: str) -> Friendship | None:
    return (await session.execute(select(Friendship).where(friendship_between(a_id, b_id)))).scalar_one_or_none()


@router.get("")
async def list_friends(user: User = Depends(require_user), session: AsyncSession = Depends(get_session)):
    """The player's friends and pending requests: each friend with their record and when they
    last played, each request with when it was sent. `me` is the same entry as a friend's for
    the player, so the page can rank everyone together."""
    rows = (
        await session.execute(
            select(Friendship).where(or_(Friendship.requester_id == user.id, Friendship.addressee_id == user.id))
        )
    ).scalars()
    other_of = {(f.addressee_id if f.requester_id == user.id else f.requester_id): f for f in rows}

    users = {u.id: u for u in (await session.execute(select(User).where(User.id.in_(other_of)))).scalars()}
    # The record (ranked games only) and the last game played (any game, as on a profile) for
    # everyone in one query.
    best = {
        user_id: (pb, last)
        for user_id, pb, last in await session.execute(
            select(
                Game.user_id,
                func.max(case((Game.is_ranked.is_(True), Game.score))),
                func.max(Game.finished_at),
            )
            .where(Game.user_id.in_([*other_of, user.id]))
            .group_by(Game.user_id)
        )
    }

    def entry(player: User) -> dict:
        pb, last = best.get(player.id, (None, None))
        return {"user": UserBrief.model_validate(player).model_dump(), "pb": pb, "last_played_at": last}

    friends, incoming, outgoing = [], [], []
    for other_id, friendship in other_of.items():
        if friendship.status == "accepted":
            friends.append(entry(users[other_id]))
        else:
            request = {
                "user": UserBrief.model_validate(users[other_id]).model_dump(),
                "requested_at": friendship.created_at,
            }
            (incoming if friendship.addressee_id == user.id else outgoing).append(request)
    by_name = lambda entry: entry["user"]["username"]  # noqa: E731

    def newest_first(requests: list[dict]) -> list[dict]:
        # The sort is stable, so requests sent at the same moment stay in name order.
        return sorted(sorted(requests, key=by_name), key=lambda request: request["requested_at"], reverse=True)

    return {
        "me": entry(user),
        "friends": sorted(friends, key=by_name),
        "incoming": newest_first(incoming),
        "outgoing": newest_first(outgoing),
    }


@router.get("/search")
async def search_players(
    q: str = Query(""),  # no length limit: anything that is not a username finds nobody
    user: User = Depends(require_user),
    session: AsyncSession = Depends(get_session),
):
    """Players whose username contains `q`, for finding someone to add. Names that start with it
    come first. Signed-in only, and never the searcher."""
    term = q.strip().removeprefix("@").lower()
    # Usernames are made of these characters only, so anything else cannot match.
    if not re.fullmatch(r"[a-z0-9_]{1,20}", term):
        return {"users": []}
    escaped = term.replace("_", r"\_")  # "_" is a wildcard in LIKE
    found = await session.execute(
        select(User)
        .where(User.username.like(f"%{escaped}%", escape="\\"), User.id != user.id)
        .order_by(case((User.username.like(f"{escaped}%", escape="\\"), 0), else_=1), User.username)
        .limit(SEARCH_LIMIT)
    )
    return {"users": [UserBrief.model_validate(found_user).model_dump() for found_user in found.scalars()]}


@router.post("/requests")
async def send_request(
    body: FriendRequestIn, user: User = Depends(require_user), session: AsyncSession = Depends(get_session)
):
    target = await _user_by_name(session, body.username)
    if target.id == user.id:
        raise APIError(409, "self_request", "You can't add yourself")
    # Read now: a rollback below would expire these rows.
    user_id, target_id, target_brief = user.id, target.id, UserBrief.model_validate(target).model_dump()

    existing = await _between(session, user.id, target.id)
    if existing is not None:
        if existing.status == "accepted":
            raise APIError(409, "already_friends", f"You're already friends with {target.username}")
        if existing.requester_id == user.id:
            raise APIError(409, "already_requested", f"You already sent {target.username} a request")
        # They asked first: asking back accepts.
        await _accept(session, existing, target_brief["username"])
        return {"status": "accepted", "user": target_brief}

    session.add(Friendship(requester_id=user_id, addressee_id=target_id))
    try:
        await session.commit()
    except IntegrityError as exc:
        # The other person sent a request at the same moment; the pair index refused a second row.
        # Theirs is then a request to this player, and asking back accepts it, as above.
        await session.rollback()
        theirs = await _between(session, user_id, target_id)
        if theirs is None or theirs.status != "pending" or theirs.requester_id != target_id:
            raise APIError(409, "already_requested", "A request between you two already exists") from exc
        await _accept(session, theirs, target_brief["username"])
        return {"status": "accepted", "user": target_brief}
    return {"status": "pending", "user": target_brief}


async def _accept(session: AsyncSession, friendship: Friendship, requester_name: str) -> None:
    """Marks a pending request accepted. If its sender cancelled it in the same moment the row is
    gone, and the answer is the same as for a request that was never there."""
    friendship.status = "accepted"
    friendship.responded_at = utcnow()
    try:
        await session.commit()
    except StaleDataError as exc:
        await session.rollback()
        raise not_found(f"No pending request from {requester_name}") from exc


@router.post("/requests/{username}/accept")
async def accept_request(
    username: str, user: User = Depends(require_user), session: AsyncSession = Depends(get_session)
):
    other = await _user_by_name(session, username)
    friendship = await _between(session, user.id, other.id)
    if friendship is None or friendship.status != "pending" or friendship.addressee_id != user.id:
        raise not_found(f"No pending request from {other.username}")
    brief = UserBrief.model_validate(other).model_dump()  # read now: a rollback would expire the row
    await _accept(session, friendship, brief["username"])
    return {"status": "accepted", "user": brief}


@router.delete("/{username}", status_code=204)
async def remove_friend(
    username: str, user: User = Depends(require_user), session: AsyncSession = Depends(get_session)
):
    """Unfriend, decline an incoming request, or cancel an outgoing one."""
    other = await _user_by_name(session, username)
    friendship = await _between(session, user.id, other.id)
    if friendship is None:
        raise not_found(f"Nothing between you and {other.username}")
    await session.delete(friendship)
    await session.commit()
    return Response(status_code=204)


@router.get("/feed", response_model=GamePage)
async def friends_feed(
    cursor: str | None = None,
    limit: int = Query(PAGE_SIZE, ge=1, le=100),
    user: User = Depends(require_user),
    session: AsyncSession = Depends(get_session),
):
    """Recent ranked games from accepted friends, newest first."""
    query = select(Game).where(Game.user_id.in_(_friend_ids(user.id)), Game.is_ranked.is_(True))
    return to_page(list((await session.execute(page_query(query, cursor, limit))).scalars().all()), limit)
