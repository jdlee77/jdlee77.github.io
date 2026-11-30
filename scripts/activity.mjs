// Which commits count as a repo's Activity (docs/adr/0018). The vocabulary is
// defined in CONTEXT.md.

/** The coding agents counted when projects.yml does not name them. */
export const DEFAULT_AGENTS = ['claude'];

/**
 * The commits written by the owner or one of their coding agents. A commit is
 * judged by the GitHub account its author address is linked to, so one linked to
 * no account is never counted, whatever name it carries.
 *
 * @param commits as GitHub's commits API returns them
 * @param owner the owner's login
 * @param agents the logins of the owner's coding agents
 */
export function countActivity(commits, owner, agents) {
  const counted = new Set([owner, ...agents].map((login) => login.toLowerCase()));
  return commits.filter((commit) => counted.has(commit.author?.login?.toLowerCase())).length;
}
