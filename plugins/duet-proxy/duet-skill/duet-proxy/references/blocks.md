# Question blocks

A Claude Code session with duet-proxy writes one block per question as the last text of its turn, then stops. Field names are always English; the content is in the user's language.

```
[duet-proxy q3] Which wording for the login screen, A or B?
A is short, B explains more.
Recommended: A, same length as the existing screens.
Options: A (recommended) / B
Type: choose an option / Outside effect: none
```

| Line | Meaning |
|---|---|
| `[duet-proxy qN] <title>` | Start of a block. `qN` numbers questions within the session; use it in the reply. |
| Line 2 | What is being decided and what the options mean. |
| Line 3 | The session's recommendation and why. |
| `Options:` | Labels separated by ` / `. The one marked `(recommended)` is the recommendation. Send the label without the marker. |
| `Type:` | `choose an option`, `yes or no`, `free text`, or `approve an action`. |
| `Outside effect:` | `none`, or what leaves the machine or cannot be undone. |

Lines may be in a slightly different order or wrap; read by field name. If a block cannot be parsed, show the raw block to the user and ask what to send.

## Card

```
<session name>: Which wording for the login screen, A or B?
A is short, B explains more. Recommended: A, same length as the existing screens.
[ A (recommended) ]  [ B ]  [ Details ]
```

- `free text`: show the summary and a text reply instead of option buttons; still offer the recommendation as a button if there is one.
- `approve an action`, or an outside effect other than `none`: state the effect on the card first, in plain words, and never pre-select.
- Several blocks in one turn: one card per block, in order; send the answers together in one message.

## Reply

```
[duet] q3: A
```

Several answers:

```
[duet] q3: A
q4: No
```
