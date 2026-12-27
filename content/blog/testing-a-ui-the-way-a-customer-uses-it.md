---
title: Testing a UI the way a customer uses it
description: Regression tests written from the screen, not from the code, and why agents make that practical.
date: '2025-12-20'
status: published
image: /images/blog/photo-ui-testing.jpg
tags:
  - Testing
  - Automation
---

Most UI tests break for the wrong reason. A class name changes, a button moves, and the test fails even though the product still works. The opposite is worse: the product breaks and no test notices, because nobody wrote a test for that path.

![Pipeline from a live UI to a report: read the page, write tests, run them, report](/images/blog/ui-regression-pipeline.svg)

## Start from what the customer sees

The idea is to test the screen, not the code behind it. An agent looks at the page, lists the elements it can interact with, and works out what a customer would try: fill the form, skip a field, enter something odd, go back.

## One scenario, one test

Each scenario becomes its own test, written from the page as it is today. That keeps tests small, so when one fails it is clear what it was checking.

## Run it on a schedule

A test that only runs when someone remembers is a test that stops running. A scheduled job repeats the whole suite and writes the results to a spreadsheet anyone can open. Nobody compiles a report by hand.

```mermaid
flowchart TD
    S[Schedule or merge] --> R[Run scenarios in a real browser]
    R --> P{All passed?}
    P -- yes --> G[Green, nothing to do]
    P -- no --> T[Attach screenshot and trace]
    T --> N[Notify the owner]
```

## Keep a person in the loop

Generated tests are a draft. A person reads them once, deletes the silly ones and keeps the ones that matter. After that the suite earns its place by catching regressions before a customer does.
