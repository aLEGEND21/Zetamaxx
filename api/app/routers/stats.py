from datetime import timedelta
from typing import Literal

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import optional_user
from app.db import get_session
from app.errors import not_found
from app.models import User, utcnow
from app.schemas.user import UserBrief
from app.services import stats
from app.services.localtime import today_in
from app.services.visibility import sees_names

router = APIRouter(prefix="/api/users", tags=["stats"])


async def get_target(session: AsyncSession, username: str) -> User:
    target = (await session.execute(select(User).where(User.username == username))).scalar_one_or_none()
    if target is None:
        raise not_found("No such user")
    return target


@router.get("/{username}/stats")
async def user_stats(
    username: str,
    settings_hash: str | None = None,
    viewer: User | None = Depends(optional_user),
    session: AsyncSession = Depends(get_session),
):
    target = await get_target(session, username)
    filters = stats.game_filters(target.id, settings_hash)
    return {
        "user": UserBrief.of(target, sees_names(viewer)).model_dump(),
        "is_self": viewer is not None and viewer.id == target.id,
        "pb": await stats.personal_best(session, filters),
        "games": await stats.games_count(session, filters),
        "recent_avg": await stats.recent_average(session, filters),
        "improvement": await stats.improvement(session, filters, utcnow()),
        "streak": await stats.streak(session, filters, today_in(target.timezone)),
        "last_played": await stats.last_played(session, filters),
    }


@router.get("/{username}/series")
async def user_series(
    username: str,
    range: Literal["games", "30d", "90d"] = "games",
    settings_hash: str | None = None,
    session: AsyncSession = Depends(get_session),
):
    """The profile's progress chart. "games" is the last 25 games, one point
    each; the other ranges cover the last N days with one point per day."""
    target = await get_target(session, username)
    today = today_in(target.timezone)
    filters = stats.game_filters(target.id, settings_hash)
    if range == "games":
        points = await stats.game_series(session, filters, stats.SERIES_GAMES)
        # The stored local time starts with the local date.
        since = points[0]["at"][:10] if points else today.isoformat()
    else:
        since_date = today - timedelta(days=stats.RANGE_DAYS[range] - 1)
        points = await stats.daily_series(session, filters, since_date)
        since = since_date.isoformat()
    return {
        "range": range,
        "from": since,
        "to": today.isoformat(),
        "per": "game" if range == "games" else "day",
        "points": points,
    }


@router.get("/{username}/activity")
async def user_activity(
    username: str,
    settings_hash: str | None = None,
    session: AsyncSession = Depends(get_session),
):
    target = await get_target(session, username)
    filters = stats.game_filters(target.id, settings_hash)
    days = await stats.activity(session, filters, today_in(target.timezone))
    return {"days": days, "total": sum(day["games"] for day in days)}


@router.get("/{username}/configs")
async def user_configs(
    username: str,
    session: AsyncSession = Depends(get_session),
):
    """Custom (unranked) configurations this user has played, for grouping history."""
    target = await get_target(session, username)
    return {"configs": await stats.custom_configs(session, target.id)}
