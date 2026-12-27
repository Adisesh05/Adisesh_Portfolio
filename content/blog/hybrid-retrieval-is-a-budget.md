---
title: Hybrid retrieval is a budget, not a stack
description: Most retrieval problems don't need another index. They need a decision about what each query is allowed to spend before it answers.
date: '2026-10-06'
image: /images/blog/photo-retrieval-budget.jpg
status: published
tags:
  - Retrieval
  - Search
---

Ask a team to describe their retrieval pipeline and you'll usually hear a stack: BM25 here, embeddings there, a reranker on top, maybe a knowledge graph planned for later. What you rarely hear is a budget. How many candidates can each stage pass on? How long is a query allowed to take? What should the system do when it runs out?

In production, the budget is the design.

## Retrieval has a cost curve

![Retrieval budget: keyword and vector candidates narrowed by a reranker, de-duplicated, then passed to the prompt, with a no-match exit](/images/blog/retrieval-budget.svg)

Every extra candidate you send to the reranker costs milliseconds. Every extra millisecond eats into the timeout budget downstream. Every passage you paste into the prompt costs tokens and attention, and past a point recall keeps climbing while precision quietly drops.

A reasonable default for an internal tool looks like this:

- Keyword and vector search each return their top 25 candidates.
- A reranker cuts that to 6.
- A diversity pass removes near-duplicates.
- The prompt gets 4 passages, each under 400 tokens.

Those numbers aren't sacred. What matters is that they're written down and measured, so when someone says "just retrieve more", you can show them what it costs.

## Know how it fails

Hybrid retrieval fails in boring, repeatable ways. Exact identifiers like invoice numbers, SKUs, and policy codes need keyword search, because embeddings blur them. Paraphrased questions need vectors, because keywords miss them. Long documents need chunking that respects headings, because splitting a table in half gives you confident nonsense.

The quickest way to see which one is hurting you is to tag each eval case with the failure it tests. After a week of runs you'll know whether your next hour belongs in the chunker, the reranker, or the query rewrite.

> A retrieval system with measured failure modes is worth more than one with a bigger index.

## Plan for the empty answer

The most overlooked line in the budget is zero. Some queries should return nothing: the policy doesn't exist, the document was never ingested, the question is out of scope. A system that always returns four passages will always find a way to sound sure.

Give retrieval a way to say "no confident match", and have the assistant tell the user. It's the cheapest hallucination fix there is, and it shows you where your corpus is thin.
