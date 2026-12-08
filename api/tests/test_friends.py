"""Friends: requests, accept / decline / cancel, and the feed."""

import asyncio
from datetime import timedelta

import pytest
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.db import SessionLocal
from app.models import Friendship
from tests.conftest import auth
from tests.helpers import add_game, post_raw, utc

NOW = utc(2026, 6, 15, 16)

CUSTOM = {
    "duration": 30,
    "ops": {"add": True, "sub": False, "mul": False, "div": False},
    "add": {"a": [1, 9], "b": [1, 9]},
    "mul": {"a": [2, 12], "b": [2, 100]},
}


async def request(client, sender, username: str):
    return await client.post("/api/friends/requests", json={"username": username}, headers=auth(sender))


async def befriend(client, a, b):
    assert (await request(client, a, b.username)).status_code == 200
    r = await client.post(f"/api/friends/requests/{a.username}/accept", headers=auth(b))
    assert r.status_code == 200, r.text


async def lists(client, user) -> dict[str, list[str]]:
    body = (await client.get("/api/friends", headers=auth(user))).json()
    return {key: [entry["user"]["username"] for entry in body[key]] for key in ("friends", "incoming", "outgoing")}


async def test_request_then_accept(client, make_user, clock):
    alice, bob = await make_user("alice"), await make_user("bob")
    r = await request(client, alice, "Bob")  # usernames are case-insensitive
    assert r.status_code == 200 and r.json()["status"] == "pending"
    assert await lists(client, alice) == {"friends": [], "incoming": [], "outgoing": ["bob"]}
    assert await lists(client, bob) == {"friends": [], "incoming": ["alice"], "outgoing": []}
    # Both sides are told when the request was sent.
    for viewer, key in ((alice, "outgoing"), (bob, "incoming")):
        body = (await client.get("/api/friends", headers=auth(viewer))).json()
        assert [entry["requested_at"] for entry in body[key]] == ["2026-06-15T16:00:00+00:00"]

    # Only the person who was asked can accept.
    assert (await client.post("/api/friends/requests/bob/accept", headers=auth(alice))).status_code == 404
    accepted = await client.post("/api/friends/requests/alice/accept", headers=auth(bob))
    assert accepted.status_code == 200 and accepted.json()["status"] == "accepted"
    assert await lists(client, alice) == {"friends": ["bob"], "incoming": [], "outgoing": []}
    assert await lists(client, bob) == {"friends": ["alice"], "incoming": [], "outgoing": []}
    async with SessionLocal() as session:
        friendship = (await session.execute(select(Friendship))).scalar_one()
    assert friendship.status == "accepted" and friendship.responded_at == NOW


async def test_requests_are_listed_newest_first(client, make_user, clock):
    alice = await make_user("alice")
    senders = [await make_user(name) for name in ("zoe", "bob", "mia")]
    targets = [await make_user(name) for name in ("yan", "cat")]
    for sender in senders:  # zoe first, mia last
        await request(client, sender, "alice")
        clock.shift(timedelta(minutes=10))
    await request(client, senders[0], "yan")  # someone else's request: not in alice's lists
    for target in targets:
        await request(client, alice, target.username)
        clock.shift(timedelta(minutes=10))
    assert await lists(client, alice) == {"friends": [], "incoming": ["mia", "bob", "zoe"], "outgoing": ["cat", "yan"]}


async def test_request_errors(client, make_user, clock):
    alice, bob = await make_user("alice"), await make_user("bob")
    cases = [("alice", 409, "self_request"), ("nobody", 404, "not_found")]
    for username, status, code in cases:
        r = await request(client, alice, username)
        assert (r.status_code, r.json()["error"]["code"]) == (status, code)
    assert (await request(client, alice, "bob")).status_code == 200
    again = await request(client, alice, "bob")
    assert (again.status_code, again.json()["error"]["code"]) == (409, "already_requested")
    await client.post("/api/friends/requests/alice/accept", headers=auth(bob))
    for sender, username in ((alice, "bob"), (bob, "alice")):
        r = await request(client, sender, username)
        assert (r.status_code, r.json()["error"]["code"]) == (409, "already_friends")
    assert (await client.post("/api/friends/requests", json={"username": "bob"})).status_code == 401


async def test_requesting_someone_who_already_asked_you_accepts(client, make_user, clock):
    alice, bob = await make_user("alice"), await make_user("bob")
    await request(client, alice, "bob")
    r = await request(client, bob, "alice")
    assert r.status_code == 200 and r.json()["status"] == "accepted"
    assert (await lists(client, alice))["friends"] == ["bob"]
    async with SessionLocal() as session:
        assert (await session.execute(select(func.count()).select_from(Friendship))).scalar() == 1


async def test_adding_each_other_at_the_same_moment_makes_friends(client, make_user, clock):
    for round_ in range(10):
        alice, bob = await make_user(f"alice{round_}"), await make_user(f"bob{round_}")
        first, second = await asyncio.gather(request(client, alice, bob.username), request(client, bob, alice.username))
        assert (first.status_code, second.status_code) == (200, 200), (first.text, second.text)
        assert sorted([first.json()["status"], second.json()["status"]]) == ["accepted", "pending"]
        assert (await lists(client, alice))["friends"] == [bob.username]


async def test_accepting_a_request_cancelled_in_the_same_moment(client, make_user, clock):
    for round_ in range(10):
        alice, bob = await make_user(f"alice{round_}"), await make_user(f"bob{round_}")
        await request(client, alice, bob.username)
        accepted, cancelled = await asyncio.gather(
            client.post(f"/api/friends/requests/{alice.username}/accept", headers=auth(bob)),
            client.delete(f"/api/friends/{bob.username}", headers=auth(alice)),
        )
        # Whichever came first, each answer is one the page understands; never a bare 500.
        assert accepted.status_code in (200, 404) and cancelled.status_code == 204, (accepted.text, cancelled.text)
        if accepted.status_code == 404:
            assert accepted.json()["error"]["code"] == "not_found"
        assert await lists(client, alice) == {"friends": [], "incoming": [], "outgoing": []}


async def test_request_body_must_be_a_plausible_username(client, make_user, clock):
    alice = await make_user("alice")
    for bad in ("", "x" * 41, "\ud800"):
        r = await post_raw(client, "/api/friends/requests", {"username": bad}, alice)
        assert (r.status_code, r.json()["error"]["code"]) == (422, "validation_error"), r.text


async def test_database_refuses_a_duplicate_pair_in_either_direction(make_user):
    alice, bob = await make_user("alice"), await make_user("bob")
    async with SessionLocal() as session:
        session.add(Friendship(requester_id=alice.id, addressee_id=bob.id))
        await session.commit()
    for requester, addressee in ((bob, alice), (alice, bob)):
        async with SessionLocal() as session:
            session.add(Friendship(requester_id=requester.id, addressee_id=addressee.id))
            with pytest.raises(IntegrityError):
                await session.commit()
    async with SessionLocal() as session:
        session.add(Friendship(requester_id=alice.id, addressee_id=alice.id))
        with pytest.raises(IntegrityError):
            await session.commit()


async def test_decline_cancel_and_unfriend(client, make_user, clock):
    alice, bob, carol = await make_user("alice"), await make_user("bob"), await make_user("carol")

    # Decline: bob deletes alice's incoming request.
    await request(client, alice, "bob")
    assert (await client.delete("/api/friends/alice", headers=auth(bob))).status_code == 204
    assert await lists(client, alice) == {"friends": [], "incoming": [], "outgoing": []}

    # Cancel: alice withdraws her own request.
    await request(client, alice, "carol")
    assert (await client.delete("/api/friends/carol", headers=auth(alice))).status_code == 204
    assert (await lists(client, carol))["incoming"] == []

    # Unfriend, from either side; afterwards a new request is possible.
    await befriend(client, alice, bob)
    assert (await client.delete("/api/friends/alice", headers=auth(bob))).status_code == 204
    assert (await lists(client, alice))["friends"] == []
    assert (await request(client, bob, "alice")).json()["status"] == "pending"

    assert (await client.delete("/api/friends/carol", headers=auth(bob))).status_code == 404
    assert (await client.delete("/api/friends/nobody", headers=auth(bob))).status_code == 404


async def test_friends_list_shows_pb_and_last_played(client, make_user, clock):
    alice = await make_user("alice")
    bob = await make_user("bob", timezone="America/Chicago", display_name="Bob B")
    carol = await make_user("carol")
    await befriend(client, alice, bob)
    await befriend(client, carol, alice)
    await add_game(bob, 41, utc(2026, 6, 10, 18))
    await add_game(bob, 55, utc(2026, 6, 12, 18))
    await add_game(bob, 38, utc(2026, 6, 14, 3, 15))  # 10:15 PM on Jun 13 in Chicago
    # A custom game counts as the last game played, as on a profile, but never as the record.
    await add_game(bob, 90, utc(2026, 6, 15, 1), settings=CUSTOM)  # 8:00 PM on Jun 14 in Chicago

    await add_game(alice, 47, utc(2026, 6, 11, 9))

    body = (await client.get("/api/friends", headers=auth(alice))).json()
    assert body["friends"] == [
        {
            "user": {"username": "bob", "display_name": "Bob B", "avatar_url": None},
            "pb": 55,
            "last_played_at": "2026-06-15T01:00:00+00:00",  # the moment itself, in UTC
        },
        {
            "user": {"username": "carol", "display_name": None, "avatar_url": None},
            "pb": None,
            "last_played_at": None,
        },
    ]
    # The player's own entry, to rank them among their friends.
    assert body["me"] == {
        "user": {"username": "alice", "display_name": None, "avatar_url": None},
        "pb": 47,
        "last_played_at": "2026-06-11T09:00:00+00:00",
    }
    # Someone with no friends still gets their own entry.
    dave = await make_user("dave")
    alone = (await client.get("/api/friends", headers=auth(dave))).json()
    assert alone == {
        "me": {
            "user": {"username": "dave", "display_name": None, "avatar_url": None},
            "pb": None,
            "last_played_at": None,
        },
        "friends": [],
        "incoming": [],
        "outgoing": [],
    }
    assert (await client.get("/api/friends")).status_code == 401


async def test_search_finds_players_by_part_of_their_username(client, make_user, clock):
    alice = await make_user("alice")
    for name in ("ali_b", "alison", "malia", "bob", "a_x", "aax"):
        await make_user(name)

    async def search(q: str, viewer=alice) -> list[str]:
        r = await client.get("/api/friends/search", params={"q": q}, headers=auth(viewer))
        assert r.status_code == 200, r.text
        return [u["username"] for u in r.json()["users"]]

    # Names that start with the text come first, then names that contain it; never the searcher.
    assert await search("ali") == ["ali_b", "alison", "malia"]
    assert await search("  @ALI ") == ["ali_b", "alison", "malia"]
    assert await search("ob") == ["bob"]
    # "_" is matched as itself, not as "any character".
    assert await search("a_") == ["a_x"]
    # Nothing to match, characters no username has, or more text than a username can be.
    for nothing in ("", "   ", "zzz", "a%", "a b", "é", "a" * 21, "someone.with.a.long.address@example-mail.test"):
        assert await search(nothing) == []
    # The searcher's own name is left out, and full names are included (viewers are signed in).
    assert "alice" not in await search("a")
    dana = await make_user("dana", display_name="Dana D")
    r = await client.get("/api/friends/search", params={"q": "dan"}, headers=auth(alice))
    assert r.json() == {"users": [{"username": dana.username, "display_name": "Dana D", "avatar_url": None}]}

    assert (await client.get("/api/friends/search", params={"q": "ali"})).status_code == 401


async def test_search_returns_a_handful_at_most(client, make_user, clock):
    alice = await make_user("alice")
    for i in range(12):
        await make_user(f"player{i:02d}")
    r = await client.get("/api/friends/search", params={"q": "player"}, headers=auth(alice))
    assert [u["username"] for u in r.json()["users"]] == [f"player{i:02d}" for i in range(8)]


async def test_friends_feed(client, make_user, clock):
    alice, bob, carol, dave = [await make_user(n) for n in ("alice", "bob", "carol", "dave")]
    await befriend(client, alice, bob)
    await befriend(client, carol, alice)
    await request(client, dave, "alice")  # pending only: not a friend yet

    await add_game(bob, 31, NOW - timedelta(hours=4))
    await add_game(carol, 32, NOW - timedelta(hours=3))
    await add_game(dave, 99, NOW - timedelta(hours=2))
    await add_game(alice, 50, NOW - timedelta(hours=1))  # my own games are not in my friends feed
    for i in range(21):
        await add_game(bob, 1, NOW - timedelta(days=1, minutes=i))

    first = (await client.get("/api/friends/feed", headers=auth(alice))).json()
    assert [(g["user"]["username"], g["score"]) for g in first["items"][:2]] == [("carol", 32), ("bob", 31)]
    # Each game says when it finished in UTC, for "3 hours ago" in the viewer's own time.
    assert first["items"][0]["finished_at"] == "2026-06-15T13:00:00Z"
    assert len(first["items"]) == 20 and first["next_cursor"]
    second = (
        await client.get("/api/friends/feed", params={"cursor": first["next_cursor"]}, headers=auth(alice))
    ).json()
    assert len(second["items"]) == 3 and second["next_cursor"] is None
    for cursor in ("garbage", "not-a-date~x", "99999999999999999999999~2026-06-15T16:00:00.000000Z~x"):
        r = await client.get("/api/friends/feed", params={"cursor": cursor}, headers=auth(alice))
        assert (r.status_code, r.json()["error"]["code"]) == (422, "invalid_cursor"), cursor
    # Ranked games only: a friend's custom game stays out of the feed.
    await add_game(carol, 77, NOW - timedelta(minutes=30), settings=CUSTOM)
    newest = (await client.get("/api/friends/feed", headers=auth(alice))).json()["items"][0]
    assert (newest["user"]["username"], newest["score"]) == ("carol", 32)
    assert (await client.get("/api/friends/feed", headers=auth(dave))).json()["items"] == []
    assert (await client.get("/api/friends/feed")).status_code == 401
