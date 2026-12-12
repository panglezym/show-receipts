# Show Receipts

Check the claims in a README before shipping it. Match paths to a repository inventory, flag statements that need evidence, and give a reviewer the exact lines to inspect.

**[Live demo](https://panglezym.github.io/show-receipts/)** · [Download offline](https://github.com/panglezym/show-receipts/releases/download/v2.0.1/show-receipts.html) · [Review skill](SKILL.md) · [Earlier Chinese guide](README.zh.md)

Install the [review skill](SKILL.md) for your agent, or [try a blind comparison](https://panglezym.github.io/skill-arena/blind.html) from the original experiment.

```sh
npx skills add panglezym/show-receipts
```

Try asking, “Which promises in this README can you verify against this checkout? Show me the evidence for each one.”

![A draft README with a missing file, a claim to review and two backed paths](docs/preview.png)

## Try it

Open the demo and select **Missing**. The draft points to a CSV absent from its file list. **Review** isolates a claim about active users and uptime. Switch to **Revised draft** to compare the edited version. Replace both text fields to audit your own document. Processing stays in the tab. Reports contain excerpts and file paths, so review them before sharing.

## Check a repository

Use Node.js 20+ with no packages. From this checkout, pass a document and the repository that contains it.

~~~sh
node scripts/audit.js README.md --root . --json
git ls-files > /tmp/receipts-inventory.txt
node scripts/audit.js README.md --tree /tmp/receipts-inventory.txt --strict
~~~

| Exit | Meaning |
| --- | --- |
| 0 | No missing paths. Review flags are advisory by default. |
| 1 | A referenced path is absent from a supplied, nonempty inventory. |
| 2 | Strict mode found a claim to review and no missing paths. |
| 3 | Usage, file access or validation failed. |

The browser and CLI use [the same rules](web/engine.js). In root mode the scanner skips symlinks, Git internals, Python caches and node_modules. It resolves relative links from the document directory. Tree mode and the browser assume a document at the repository root. Provide one path per line. File line numbers refer to that inventory or the sorted root listing. A directory can be backed by a child path.

The scanner recognizes simple inline paths, relative Markdown links, selected npm and Python commands, and a limited set of quantitative or production claims. It skips fenced examples and unfinished roadmap entries. It does not implement a full Markdown parser, visit URLs, execute commands, inspect file contents or establish the truth of a statistic. An incomplete inventory can cause false alarms. An empty one produces review flags.

## AI review and evidence

Give the [review skill](SKILL.md) the document, original sources and inventory. Its job is to compare meanings, distinguish missing proof from contradiction and propose conservative edits. The offline interface uses deterministic checks and makes no model calls. The [legacy Python checker](scripts/check.py) remains available and uses different matching rules.

[Historical evaluations](eval/) and [earlier English notes](README.en.md) describe tests on the original 0.1.0 skill. The frozen keys and reports remain unchanged. Those results do not measure the new scanner. The [v2 regression suite](tests/audit.test.js) uses fresh fixtures.

## Development

Run `node --test tests/*.test.js` to check path handling and exit codes. Rebuild the offline page with `python3 -B tools/build.py` using Python 3.9+. Edit the sources in [web](web/).

[MIT license](LICENSE)

## More from the same author

[Try the skill blind test](https://panglezym.github.io/skill-arena/blind.html) · [Follow @panglezym on GitHub](https://github.com/panglezym)
