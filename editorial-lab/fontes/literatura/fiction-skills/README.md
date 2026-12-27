# fiction-skills

Claude Code skills for developing fiction, in any genre. They help you set up a story, outline it, find references for it, build its people and world, and stress-test it.

These skills interview you. They don't write your story. Most of them ask questions before they offer anything, and anything they suggest stays marked as a suggestion until you accept it. The story is yours.

The skills work as one suite. They share a story folder, a vocabulary (see [GLOSSARY.md](GLOSSARY.md)), and a set of conventions, so each skill can pick up where another left off.

## Principles

- **Your material outranks the model's.** Skills read your notes and your touchstones catalog before reaching for general knowledge. Anything drawn from general knowledge is labeled unvetted.
- **Provenance is always visible.** Every element a skill writes is tagged `[notes]`, `[implied]`, or `[new]`. Accepted suggestions drop the tag.
- **The Story Contract keeps the story consistent.** Genre, tone, themes, speculative rules, hard no's, and structure are agreed once, in `00_contract.md`. Skills flag suggestions that bend the contract instead of quietly dropping them.
- **No structure is assumed.** You pick one (three-act, Save the Cat, Kishōtenketsu, Story Circle, emergent causal chains) or none.
- **Nothing gets written without your yes.** Skills show the file or diff first.

## Story folder

Every story lives in one folder. Skills find each other's work by these fixed names.

```
the-long-dark/
├── 00_contract.md        # premise + Story Contract        fiction-story-init, fiction-outline, fiction-organize
├── 01_world/
│   ├── index.md          # world premise, core rules, topics  fiction-story-init, fiction-world
│   └── the-church.md     # one file per topic               fiction-organize, fiction-world
├── 02_characters/
│   ├── index.md          # roster; minor characters live here  fiction-story-init, fiction-character
│   └── mara-voss.md      # one file per major character     fiction-organize, fiction-character
├── 03_outline.md         # spine + units + loose threads    fiction-outline, fiction-reconcile, fiction-organize
├── 04_relationships.md   #                                  fiction-story-init, fiction-relationships, fiction-organize
├── 05_scenes/            # one file per outline unit         fiction-beats
├── refs/                 # reference sheets                  fiction-touchstone
├── notes/                # your unsorted notes; processed ones move to notes/organized/  fiction-organize
├── open-questions.md     # parked items from every skill
└── sources.md            # the documents the folder was built from
```

Each world fact lives in exactly one topic file. Other files link to it rather than restating it.

`notes/` is your inbox. Drop phone jots, transcripts, or pasted chats there, then run `/fiction-organize` to work them into the other files.

## Skills

The skills come in two kinds. Planning skills build the story. Diagnostic skills test what you've already built and tell you where it's weak.

Each one declares a short alias in its frontmatter. Hosts that support aliases let you type the short form.

### Planning

| Skill | Alias | What it does |
| --- | --- | --- |
| `fiction-story-init` | `story-init` | Create the story folder from a concept or from existing documents |
| `fiction-organize` | `organize` | Work scattered notes into characters, world, relationships, and loose threads for the outline |
| `fiction-outline` | `story-outline` | Complete the Story Contract and build the outline, one question at a time |
| `fiction-reconcile` | `reconcile` | Update the outline after a draft goes somewhere the outline didn't plan |
| `fiction-touchstone` | `touchstone` | Build reference sheets from your touchstones catalog, and capture new touchstones |
| `fiction-conflict` | `conflict` | Check whether a scene, subplot, or story has working conflict on all three layers |
| `fiction-beats` | `beats` | Break a scene, chapter, or sequence into its beats |
| `fiction-character` | `character` | Check a character's voice and consistency, and whether their arc is moving |
| `fiction-arc` | `arc` | Map the narrative arc and find where the shape is thin or missing a turn |
| `fiction-relationships` | `relationships` | Develop the dynamic between two characters |
| `fiction-world` | `world` | Check world-building details for internal consistency |
| `fiction-next` | `whats-next` | Find directions when you're stuck, each priced with what it costs |

### Diagnostic

| Skill | Alias | What it does |
| --- | --- | --- |
| `fiction-plausibility` | `plausibility` | Stress-test a scene or story's internal logic |
| `fiction-gaps` | `gaps` | Find missing scenes, unresolved setups, and continuity gaps |
| `fiction-pressure` | `pressure` | Stress-test for predictability, low stakes, and absent consequence |
| `fiction-scene` | `scene` | Diagnose a scene through a goal-conflict-outcome craft check |

### Other

| Skill | Alias | What it does |
| --- | --- | --- |
| `fiction-workflow` | `workflow` | Show the recommended order and the next step for your story |

`fiction-architect` is retired, replaced by `fiction-outline`.

### Why the prefix

Every skill is named `fiction-*` because a Claude Code install drops it into one namespace alongside everything else, where a skill called `scene` would be anyone's. The alias gives back the short name in hosts that have their own namespace, like an app that ships the suite as its built-in pack. Two of the aliases aren't the prefix stripped off: `fiction-outline` aliases to `story-outline`, because a writing app's "outline" usually means its own outline view, and `fiction-next` aliases to `whats-next`, because `/next` on its own says nothing.

## Recommended order

`/fiction-workflow` prints this any time and tells you the next step for the story in front of it. The canonical names are below; the aliases in the tables above work wherever the host supports them.

Planning runs roughly in this order:

1. `/fiction-story-init` to create the story folder
2. `/fiction-organize` to work your notes into the folder, and again whenever `notes/` fills up
3. `/fiction-outline` for the contract and structure
4. `/fiction-touchstone` whenever you want references
5. `/fiction-conflict` before expanding scenes
6. `/fiction-beats` to expand outline units
7. `/fiction-character`, `/fiction-arc`, `/fiction-relationships` for the people
8. `/fiction-world` for the setting
9. `/fiction-next` when you don't know what happens next
10. `/fiction-reconcile` whenever a draft departs from its outline units

Diagnostics have no fixed order. Run one whenever there's something to test:

- `/fiction-plausibility` once the premise and world rules exist
- `/fiction-gaps` and `/fiction-pressure` on an outline or a draft
- `/fiction-scene` on a scene that isn't working

## Setup

### Install

With the [skills CLI](https://github.com/vercel-labs/skills):

```bash
npx skills@latest add robskidmore/fiction-skills
```

Or as a Claude Code plugin:

```
/plugin marketplace add robskidmore/fiction-skills
/plugin install fiction-skills
```

### Embedding the suite in an application

An app that ships the suite as its own built-in skill pack takes it as a pinned dependency and points its skill loader at the installed `skills/` directory. Tags are the pin, so an app upgrades when it chooses to.

```json
"@robskidmore/fiction-skills": "github:robskidmore/fiction-skills#v0.4.0"
```

Nothing is compiled, so there is no build step. To work on the suite against a live app, override the dependency to a local path and revert the override before committing.

### Suite config

Suite-wide settings live in YAML frontmatter in `~/.config/fiction-skills/config.md`. Skills that need a missing key ask once and offer to write it.

```yaml
---
touchstones_catalog: ~/Writing/touchstones
---
```

### Touchstones catalog

The catalog is your own record of lessons from specific works: what to emulate, what to avoid, and where in the work to look. It lives outside this repo because it's yours. Run `/fiction-touchstone` with no catalog configured and it offers to create one from [`catalog-template/`](skills/fiction-touchstone/catalog-template/), then interview you to fill it.

Without a catalog, `fiction-outline` still works. It builds reference profiles from general knowledge and labels them unvetted.

## Suite conventions

This is the canonical copy. Every skill that reads or writes a story folder carries the same block in its `SKILL.md`, so each skill works on its own however it was installed. Change it here first, then copy it into each skill. See [ADR 0001](docs/adr/0001-conventions-copied-into-each-skill.md). `fiction-workflow` is the one exception: it prints a sequence and never touches a story file.


- **Story folder.** One folder per story, with fixed names: `00_contract.md`, `01_world/` (`index.md` plus one file per topic), `02_characters/` (`index.md` plus one file per major character), `03_outline.md`, `04_relationships.md`, `05_scenes/` (one file per outline unit), `refs/`, `notes/`, `open-questions.md`, `sources.md`. A skill that writes one of those files needs the folder. If there isn't one, point the user to `/fiction-story-init` and stop. A skill that reads a target and reports on it needs no folder: say once that there isn't one, then work on what the user gave you.
- **Notes.** `notes/` is the user's inbox of unsorted material, and `fiction-organize` is the skill that reads it. When it holds notes outside `notes/organized/`, tell the user once how many and suggest `/fiction-organize`.
- **Reaching files.** The filenames above are literal. How you reach a file is the host's business, so read `00_contract.md` however this host reads files. If you can't reach it, ask the user to share it. Don't guess why you couldn't: a file that doesn't exist and a file you aren't allowed to see look the same from here.
- **Story Contract.** Read `00_contract.md` before suggesting anything, whenever you can reach it. When a suggestion bends the contract, say so ("this bends your tone rule. Intentional?"). Never silently drop an idea because it breaks the contract.
- **The story is the user's.** Look up facts in the story folder. Put decisions to the user. Never present invented material as established.
- **Provenance tags.** Tag every element you write: `[notes]` from the user's material, `[implied]` a logical implication of it, `[new]` your suggestion. When the user accepts a `[new]` item, drop the tag.
- **One question at a time,** each with your recommended answer and a one-line reason. "Park it" moves the question to `open-questions.md`. "Batch mode" turns minor items into one accept/reject list. Structural questions stay one at a time.
- **Open questions.** Each story has one `open-questions.md`. Add items as `- [ ]` with the skill and date, and check them off when resolved.
- **Approval before writing.** Show the new file or diff and wait for an explicit yes. Update existing files in place and keep content the user didn't change.
- **Citations.** `Creator, *Title* (medium, Year)`, for example `Kazuo Ishiguro, *Never Let Me Go* (novel, 2005)`.
- **Suite config.** Settings live in YAML frontmatter in `~/.config/fiction-skills/config.md`. If a key you need is missing, ask once and offer to write it.
- **Touchstones catalog.** If `touchstones_catalog` is set but the folder can't be reached, say so and stop. Never fall back to general knowledge without telling the user.

## Hosts

A skill runs inside whatever application loaded it, and that application decides how the skill reaches files. In Claude Code it reads them directly. In an app with its own permission model it reads whatever the user has put in reach, and may get nothing. No skill names its host, detects one, or behaves differently in one ([ADR 0002](docs/adr/0002-skills-name-no-host-application.md)). It names the file it wants and asks the user to share anything it can't open.

One consequence worth knowing: a skill can't tell a file that doesn't exist from a file it isn't allowed to see. It must say it couldn't reach the file, not guess why.

## License

MIT
