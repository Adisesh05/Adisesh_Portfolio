---
title: A small eval pyramid for AI features
description: Many cheap checks, some scenario evals, and a few human reviews. A way to keep quality up without slowing every release.
date: '2026-05-09'
status: published
image: /images/blog/photo-eval-pyramid.jpg
tags:
  - Evaluation
  - Quality
---

Teams often treat evaluation as one big thing: either a heavy benchmark nobody runs, or a quick look at three outputs. A pyramid fits better, the same way it does for software tests.

![An eval pyramid: fast checks at the base, scenario evals in the middle, human review at the top](/images/blog/eval-pyramid.svg)

## The base: fast checks on every change

Hundreds of small checks that run in seconds. Does the output parse? Does it stay within length? Does it refuse what it should refuse? They are not clever, but they catch the silly breakages the moment they happen.

## The middle: scenario evals

Dozens of realistic cases, each with a clear idea of what good looks like. These run before a release, and they are where you notice that a prompt tweak helped one case and quietly hurt three others.

## The top: a person reads a sample

A handful of outputs, read by someone who knows the product. This is slow and expensive, so it stays small, but it finds the problems no automatic check was written for.

## Move things down the pyramid

Every time a human review finds a new kind of failure, write a scenario for it. When a scenario keeps failing for the same reason, turn it into a fast check. Over time the expensive layers get cheaper and the base gets stronger.
