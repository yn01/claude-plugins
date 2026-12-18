// duet-proxy — the question block a Duet-linked session writes instead of asking.
//
// The format is shared with the Duet skill (duet-skill/duet-proxy/references/
// blocks.md). Change both together. One block per question:
//
//   [duet-proxy q3] Which wording for the login screen, A or B?
//   A is short, B explains more.
//   Recommended: A, same length as the existing screens.
//   Options: A (recommended) / B
//   Type: choose an option / Outside effect: none
//
// The field names (Options, Type, Outside effect) stay in English so the Duet
// skill can find them; everything else is in the user's language.

export const TYPES = ['choose an option', 'yes or no', 'free text', 'approve an action'];

/** The permissionDecisionReason that denies AskUserQuestion and asks for blocks. */
export function blockInstructions(items, firstNumber, why) {
  const nums = items.map((_, i) => `q${firstNumber + i}`);
  const list = items.map((q, i) => `- [duet-proxy ${nums[i]}] ${q.question}`).join('\n');
  return [
    `duet-proxy: this session is linked to Claude Duet${why ? ` (${why})` : ''}, and no rule of the user answers ${items.length > 1 ? 'these questions' : 'this question'}.`,
    'Do not ask in the terminal. Instead, end your turn with one question block per question as the LAST text of your reply, then stop and wait.',
    'Duet reads the blocks and shows the user one-tap cards; the user\'s answer comes back as the next message.',
    '',
    'Block format (field names in English, content in the user\'s language, no Markdown around it):',
    '[duet-proxy qN] <the question as a title>',
    '<one line: what is being decided and what each option means>',
    'Recommended: <your recommendation and why, in one sentence>',
    'Options: <label 1> (recommended) / <label 2> / ...',
    `Type: <one of: ${TYPES.join(', ')}> / Outside effect: <none, or what leaves this machine or cannot be undone>`,
    '',
    'Use these numbers and titles:',
    list,
    '',
    'Put the block(s) after everything else, with nothing following them. Do not start any other work in this turn.',
  ].join('\n');
}
