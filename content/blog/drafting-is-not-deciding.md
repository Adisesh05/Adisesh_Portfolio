---
title: Drafting is not deciding
description: The assistants that last on real teams prepare a decision for a person. They don't make it for them.
date: '2026-09-12'
image: /images/blog/cover-draft-decide.svg
status: published
tags:
  - Human-in-the-loop
  - Guardrails
---

The first version of most work assistants is an autopilot. A draft comes in, the agent rewrites a paragraph, swaps a headline, and publishes. It demos well. Then a reader spots a sentence the model made up, and the team switches it off.

The version that stays on does something smaller. It prepares a decision for a person. It proposes the edit inline, shows the evidence, keeps the original one keystroke away, and waits.

## Make the handoff cheap

![A draft goes to a review card, a person approves, edits or rejects, a policy check runs, and every decision is logged](/images/blog/draft-handoff.svg)

Human-in-the-loop only works if reviewing is faster than doing the work yourself. So the draft has to arrive with everything a person needs to approve it in a few seconds:

- The proposed change, shown next to the original it replaces.
- The sources it's based on, one click away.
- A confidence signal framed as "what could be wrong", not a decimal.
- A single keystroke to edit, approve, or revert.

If approving takes longer than writing it from scratch, people will ignore the assistant or, worse, rubber-stamp it.

## Track approvals, not just accuracy

Offline scores tell you how often the draft was right. They don't tell you whether a person caught it when it was wrong. Log every approval, edit, and rejection with the draft attached. That log becomes your best eval set and your early warning.

> A rejection isn't a failure. A rejection you never saw is.

When edit rates climb on one type of content, narrow the assistant's scope: fewer tools, fewer retrieval routes, a shorter draft. Give it more autonomy one measured step at a time.

## Put guardrails at the edges

Check policy where an action leaves the system: before an email goes out, before a revision goes live, before a status changes. Check the structured fields (recipient, version, owner, approval state) and not the prose. A person can review prose. Code should verify state.

Drafting is the model's job. Deciding stays with the people who own the outcome.
