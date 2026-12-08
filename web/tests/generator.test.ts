// The shared-fixture contract test. Never skip it.
import { describe, expect, it } from "vitest";
import fixture from "../../shared/fixtures/problems.json";
import { answerOf, displayProblem, drawInt, generateSequence } from "@/lib/generator";
import { mulberry32 } from "@/lib/prng";
import {
  STANDARD,
  cloneSettings,
  isStandard,
  parseSettings,
  settingsSummary,
  validateSettings,
  type GameSettings,
  type Op,
} from "@/lib/settings";

type Row = [Op, number, number, number, string];
const configs = fixture.configs as unknown as Record<string, GameSettings>;
const problems = fixture.problems as unknown as Record<string, Record<string, Row[]>>;
const prng = fixture.prng as Record<string, number[]>;

describe("mulberry32", () => {
  it("matches the canonical reference values", () => {
    const rng = mulberry32(1);
    const firstThree = [rng(), rng(), rng()].map((x) => Math.floor(x * 4294967296));
    expect(firstThree).toEqual([2693262067, 11749833, 2265367787]);
  });

  it.each(fixture.seeds)("matches the Python fixture for seed %i", (seed) => {
    const rng = mulberry32(seed);
    expect(Array.from({ length: 10 }, () => rng())).toEqual(prng[String(seed)]);
  });
});

describe("generator", () => {
  it("has the expected fixture shape", () => {
    expect(fixture.seeds).toHaveLength(5);
    expect(Object.keys(configs).sort()).toEqual(["custom", "standard"]);
    expect(configs.standard).toEqual(STANDARD);
  });

  for (const config of ["standard", "custom"]) {
    it.each(fixture.seeds)(`reproduces the ${config} fixture for seed %i`, (seed) => {
      const got = generateSequence(seed, configs[config], fixture.count).map(
        (p): Row => [p.op, p.a, p.b, p.answer, p.display],
      );
      expect(got).toHaveLength(200);
      expect(got).toEqual(problems[config][String(seed)]);
    });
  }

  it("can rebuild display and answer from the stored {op, a, b}", () => {
    for (const p of generateSequence(7, STANDARD, 500)) {
      expect(displayProblem(p.op, p.a, p.b)).toBe(p.display);
      expect(answerOf(p.op, p.a, p.b)).toBe(p.answer);
    }
  });

  it("draws cover the inclusive range", () => {
    const rng = mulberry32(99);
    const seen = new Set(Array.from({ length: 500 }, () => drawInt(rng, 2, 5)));
    expect([...seen].sort()).toEqual([2, 3, 4, 5]);
  });
});

describe("settings", () => {
  it("recognises the standard config", () => {
    expect(isStandard(STANDARD)).toBe(true);
    expect(isStandard({ ...STANDARD, duration: 60 })).toBe(false);
    expect(validateSettings(STANDARD)).toBeNull();
  });

  it("rebuilds stored settings into exactly the shape the server accepts, or refuses them", () => {
    // What was saved comes back as it was, key order aside.
    const custom = { ...cloneSettings(STANDARD), duration: 60, ops: { add: false, sub: true, mul: true, div: false } };
    expect(parseSettings(JSON.parse(JSON.stringify(custom)))).toEqual(custom);
    // Extra keys are dropped: the server refuses a request that has any.
    const extra = { ...cloneSettings(STANDARD), mode: "custom", ops: { ...STANDARD.ops, pow: false }, add: { ...STANDARD.add, c: [1, 2] } };
    expect(parseSettings(extra)).toEqual(STANDARD);
    // Anything missing, of the wrong type or out of range is refused whole.
    const broken: unknown[] = [
      null,
      "settings",
      [],
      {},
      { ...STANDARD, ops: { add: true, sub: true, mul: true } },
      { ...STANDARD, ops: { ...STANDARD.ops, div: 1 } },
      { ...STANDARD, ops: { ...STANDARD.ops, div: "false" } },
      { ...STANDARD, add: { a: [2, 100, 7], b: [2, 100] } },
      { ...STANDARD, add: { a: [2], b: [2, 100] } },
      { ...STANDARD, add: { a: ["2", "100"], b: [2, 100] } },
      { ...STANDARD, mul: { a: [12, 2], b: [2, 100] } },
      { ...STANDARD, duration: 45 },
      { ...STANDARD, duration: "120" },
      { ...STANDARD, ops: { add: false, sub: false, mul: false, div: false } },
    ];
    for (const value of broken) expect(parseSettings(value), JSON.stringify(value)).toBeNull();
  });

  it("summarises a game's settings: its length, and a row per pair of operations in use", () => {
    expect(settingsSummary(STANDARD)).toEqual({
      seconds: 120,
      rows: [
        { signs: "+ −", a: "2–100", b: "2–100" },
        { signs: "× ÷", a: "2–12", b: "2–100" },
      ],
    });
    const custom = { ...cloneSettings(STANDARD), duration: 60, ops: { add: false, sub: true, mul: false, div: false } };
    custom.add.a = [10, 99];
    // Subtraction alone still uses the addition ranges; the multiplication pair is off, so it has no row.
    expect(settingsSummary(custom)).toEqual({ seconds: 60, rows: [{ signs: "−", a: "10–99", b: "2–100" }] });
  });

  it("rejects invalid configs", () => {
    expect(validateSettings({ ...STANDARD, duration: 45 })).not.toBeNull();
    expect(validateSettings({ ...STANDARD, ops: { add: false, sub: false, mul: false, div: false } })).not.toBeNull();
    expect(validateSettings({ ...STANDARD, add: { a: [50, 10], b: [2, 100] } })).not.toBeNull();
    expect(validateSettings({ ...STANDARD, mul: { a: [0, 12], b: [2, 100] } })).not.toBeNull();
  });
});
