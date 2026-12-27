---
title: Route the query before you retrieve
description: Not every question needs the same search. A small router in front of retrieval saves time and improves answers.
date: '2026-02-14'
status: published
image: /images/blog/photo-query-routing.jpg
tags:
  - Retrieval
  - RAG
---

A retrieval pipeline that treats every question the same is either too slow for the easy ones or too weak for the hard ones. A short routing step fixes both.

![A router sends each query to keyword search, vector search, or vector search with reranking](/images/blog/query-routing.svg)

## Three questions, three paths

"Find invoice INV-2041" is an exact lookup. Keyword search wins and nothing fancier is needed. "How do refunds work for late deliveries" is about meaning, so vector search fits. "Compare the refund and replacement policy and tell me which applies to bulk orders" is vague and multi-part, so it earns a rerank.

## Keep the router boring

The router does not need to be clever. A few rules plus a small classifier is enough to start. What matters is that the choice is explicit and logged, so you can see which path an answer took.

## Give every path a budget

Each path gets its own limits: how many candidates it may pass on, how long it may take, and what it does when it runs out. Without that, the slowest path sets the speed for everyone.

## Always answer from the sources

Whatever path ran, the answer is written only from what it found. If nothing relevant came back, the right answer is that the sources do not cover it.
