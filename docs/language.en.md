# Little L 1 language reference

A Little L world is a UTF-8 text file (`.ll`). Start with `little 1`. Write one instruction per line and separate words with whitespace. Indentation is optional. Blank lines and everything after `//` are ignored.

Coordinates are right-handed, with +Y up. Use meters for lengths, degrees for angles and seconds for time. This complete world places seven beacons in a circle on water.

```text
little 1
seed 81
view 6 4 10 0 1 0
sky #5a9ec2 #ffebc5
sun -6 7 4
water 0 #39979a
mat stone #ded0aa rock
def beacon
  rod foot stone 0.55 0.3 2.2
  orb lamp #ffd45f 0.35 0.35 0.35 at 0 2.3 0
end
ring towers 7 3
  use tower beacon
end
```

## World settings

All settings are optional and belong at the top level. Use each once at most, except `mat`, which allows one entry per name. Colors use six hexadecimal digits (`#rrggbb`).

| Syntax | Meaning |
|---|---|
| `seed integer` | Random seed from 0 to 2147483647. Default is 1. |
| `view eyeX eyeY eyeZ targetX targetY targetZ` | Camera and target. Keep them at least 0.001 m apart in the XZ plane. Default is `6 4 10 0 1 0`. |
| `sky zenithColor horizonColor` | Sky gradient. Default is `#4286ba #ffefce`. |
| `sun x y z` | Direction toward the sun. Y must be positive. Default is `-4 7 3`. |
| `water y color` or `land y color` | One horizontal plane at height Y. Omit both for an open sky with no ground. |
| `mat name color surface` | Define a material. Choose `matte`, `rock`, `wood`, `leaf`, `metal` or `glow`. A glowing surface lights only itself. |

## Shapes

IDs and names are case-sensitive. Start with an ASCII letter and use up to 48 characters total, including letters, digits, hyphens and underscores. Sibling IDs must be unique. For `material`, use a material name or a color directly for a matte finish.

| Syntax | Local geometry |
|---|---|
| `orb id material rx ry rz` | Ellipsoid centered at the origin. Give the three radii. |
| `box id material width height depth` | Box centered at the origin. Give the full dimensions. |
| `rod id material baseRadius topRadius height` | Cylinder or tapered rod extending up from the origin at the center of its base. Set the top radius to zero for a cone. |
| `hoop id material majorRadius tubeRadius` | Torus centered at the origin in the XZ plane. The tube radius must be smaller than the major radius. |
| `tri id material x1 y1 z1 x2 y2 z2 x3 y3 z3` | Double-sided triangle with three local vertices. Minimum area before transforms is 5 × 10⁻¹¹ m². |

Dimensions must be positive except for the cone tip. Vertex coordinates can be zero or negative.

## Definitions, groups and copies

Each block starts with one of the lines below. Put its contents on subsequent lines and close it with `end` on its own line. Blocks can nest. Counts are fixed integers from 1 to 1024.

| Opening line | Effect |
|---|---|
| `def name` | Define reusable contents at the top level. A definition draws nothing by itself. |
| `group id` | Give the contents a shared coordinate system. |
| `row id count dx dy dz` | Start at the origin and add the step vector for each successive copy. |
| `ring id count radius` | Space copies evenly in the XZ plane, starting on +Z and moving toward +X. Each copy faces outward along its local +Z. Use a positive radius. |
| `scatter id count width depth` | Place copies in an XZ rectangle centered at the origin with random rotations about Y. Width and depth must be positive. |

Write `use id name` on a single line to instantiate a definition. It takes no `end`. Definitions and materials can appear after their first use. Circular references are invalid.

## Placement, motion and visibility

Append options to shapes, `use`, `group`, `row`, `ring` or `scatter` in any order, each at most once. Options on a repeat block affect the whole collection. Put options on its contents to vary individual copies.

| Option | Effect |
|---|---|
| `at x y z` | Position in parent coordinates. |
| `rot x y z` | Rotation around the local origin. |
| `scale x y z` | Positive scale factors along local axes. |
| `spin x y z` | Rotation rates in degrees per second. |
| `bob amplitude period` | Sinusoidal offset along the parent's Y axis. |
| `sway angle period` | Sinusoidal rotation about Z, with the given angular amplitude. |
| `near distance` | Skip this node and its descendants when the camera is farther than this distance from the node's world-space origin. |

Periods and distances must be positive. Apply scale first, then rotate about Z, X and Y in that order, then translate.

## Numbers and variation

Use decimal numbers such as `2`, `.5` or `-0.25`. Except for the seed, each number must be zero or have an absolute value from 0.000001 to 10000. This also applies to evaluated arguments. Little L has no general expressions, executable code or external references.

Shape arguments, repeat spacing and extents, and option values accept two additional forms. Keep settings, copy counts and `edit` values fixed.

- `min~max` samples a value determined by the seed, expanded ID (including copy indices), argument name and position. Keep `min` at or below `max`. Moving an unrelated line leaves the result unchanged.
- `start:step` adds the step once per index of the innermost enclosing repeat, starting at index zero. For example, `at 0 0:0.25 0` raises successive copies by 0.25 m each. Outside a repeat, the value is `start`.

## Change one copy

Add one top-level `edit` line per target. In the example, append `edit towers[2]/tower/lamp tint #00caff` to turn only the third lamp blue. To hide the entire third beacon, use `edit towers[2] hide`.

The word after `edit` is the expanded ID. Join IDs with `/`, use zero-based copy indices in brackets and include the ID of each `use` (`tower`). Omit the definition name (`beacon`). Double-click a shape in the studio to see its expanded ID.

Choose one or more changes, each at most once per line. `tint color` changes a shape's color and preserves its surface. `move x y z` adds an offset in parent coordinates. `hide` hides the target and all descendants.

Edits persist in the source. Remove an edit in the same change that removes its target. If a different object takes over the same ID and index, the edit will apply to that object.

## Update a running world

`new World(source)` starts at revision 0. Read `world.snapshot()` to get `{revision, source}`. Pass one JSON object to `world.apply(change)`. Set `base` to the current revision and supply either `ops` or a complete `source`. The following patch changes every lamp in the original example and adds a moon.

```json
{"base":0,"ops":[
  {"op":"set","path":"beacon/lamp","code":"orb lamp #fa6840 .5 .5 .5 at 0 2.3 0"},
  {"op":"add","path":"","code":"orb moon #ffffcc 2 2 2 at -6 6 -7"}
]}
```

Use **source paths** for operations. Join the IDs as written in the source with `/`. A change inside a definition affects all its uses.

- `add` appends one item to a block. Use `""` for the root.
- `set` replaces a line or an entire block. Keep the same ID.
- `remove` deletes the item. Omit `code`.

For `add` and `set`, supply one complete item as `code`. Encode line breaks as `\n` in JSON. Setting paths are `@seed`, `@view`, `@sky`, `@sun`, `@ground` (water or land) and `@mat/name`. Add missing settings at the root. To change one copy, first add its `edit` line at the root. Then use `set` or `remove` at a path such as `@edit/towers[2]/tower/lamp`.

For a full replacement, send the complete document, for example `{"base":0,"source":"little 1\nland 0 #669955"}`. Operations resolve in order. A valid change increments the revision once and returns the new snapshot. A stale revision, syntax error, invalid reference or exceeded limit rejects the entire change. Read the latest snapshot before retrying.

## Limits

A document can contain up to 65,536 UTF-8 bytes and 2,048 lines. Expansion allows 8,192 nodes, including groups, uses, repeat blocks and individual copies. The depth limit is 20, including references and definitions. A patch accepts 1 to 32 operations.

Along each path, the product of the smallest scale factors must stay at or above 0.00001 and the product of the largest at or below 10000. Dimensions and periods in unused definitions are checked only when instantiated.
