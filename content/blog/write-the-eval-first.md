---
title: Write the eval before you touch the prompt
description: Tweaking a prompt feels like progress because every change gives you an answer. An eval is what tells you whether the change helped.
date: '2026-11-18'
image: /images/blog/photo-eval-first.jpg
status: published
tags:
  - Evaluation
  - Agents
---

The habit that costs applied AI teams the most time is prompt-driven development. Someone opens the playground, changes a sentence, reads three outputs, and says the prompt is better. It feels like progress because every change produces an answer. Nothing in that loop tells you whether the change actually held up.

An eval flips the order. Before the prompt, before the retrieval tweak, before the model upgrade, you write down what "good" looks like as a set of cases you can run in seconds.

![The eval loop: write cases, run the eval, change one thing, compare scores, merge in CI](/images/blog/eval-loop.svg)

## Start with twenty cases, not two hundred

The first version should fit on one screen. If you have real traffic, pull cases from it: support tickets, reconciliation rows, the questions your team really asks. If you don't, write twenty by hand that cover the shapes of the task:

- The ordinary case that must never break.
- The edge case where the input is incomplete or contradictory.
- The case where the right answer is "I don't know".
- The case a colleague got wrong last week.

Twenty good cases catch most regressions. Two hundred sloppy ones mostly catch noise.

## Grade what the business cares about

It's tempting to grade tone and fluency because they're easy to read. Grade the outcome instead. Is the invoice number it cited real? Does the journal entry it drafted balance? Did the ticket land in the right queue? If you can't avoid a rubric, keep it in the repo and version it like code.

> If two reviewers can disagree about whether a case passed, the case isn't finished.

For anything that reaches a customer, pair an automated grader with a human sampling review. The grader runs on every change, and the human keeps the grader honest.

## Put it in the pipeline

An eval that only runs when someone remembers is just documentation. Run it in CI so a prompt or model change has to pass before it merges. Post the score on the pull request, and fail loudly when a case that used to pass breaks.

Then when someone asks whether the new prompt is better, you don't have to argue. You point at the table.
