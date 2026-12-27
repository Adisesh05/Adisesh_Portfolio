---
title: An agent needs a place to stop
description: Most agent failures are loops that never end or actions that should have asked first. Build the stopping rules before the cleverness.
date: '2025-09-06'
status: published
image: /images/blog/photo-agent-stop.jpg
tags:
  - Agents
  - Reliability
---

The first version of an agent is usually a loop: plan, act, observe, repeat. It looks great until the day it repeats forever, or does something it should have asked about.

![An agent loop with a check step that can stop or hand over to a person](/images/blog/agent-loop.svg)

## Put the check inside the loop

After every observation the agent asks three questions. Is the task done? Is the next step safe? Is there budget left? Only a yes to all three sends it round again.

## Give it a budget

A step limit and a token limit are cheap to add and save a lot of pain. When either runs out, the agent stops and says why, instead of quietly burning money.

## Know when to hand over

Some actions are not worth the risk: sending an email, changing a record, spending something. Low confidence is also a reason. In both cases the right move is to prepare the action and show it to a person, not to take it.

```mermaid
flowchart TD
    A[Agent takes a step] --> B{Goal met?}
    B -- yes --> Z[Return the answer]
    B -- no --> C{Budget left?}
    C -- no --> H[Hand over to a person]
    C -- yes --> D{Same action repeated?}
    D -- yes --> H
    D -- no --> A
```

## Detect loops

If the agent calls the same tool with the same input twice, something is wrong. A simple repeat check catches a surprising number of runaway runs.

None of this makes the agent smarter. It makes it safe to leave running, which is what matters when real users depend on it.
