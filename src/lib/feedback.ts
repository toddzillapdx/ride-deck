/** Where beta feedback goes, and a mail link that opens the person's own mail app with a few prompts filled in. */
export const FEEDBACK_EMAIL = "hello@ridedeck.app";
export const feedbackMailto = (email = FEEDBACK_EMAIL): string => {
  const subject = "RideDeck beta feedback";
  const body = ["What I rode:", "", "What worked:", "", "What didn't:", "", "(Thanks! A phone model and iOS version help too.)"].join("\n");
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};
