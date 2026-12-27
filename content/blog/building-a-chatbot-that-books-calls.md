---
title: Building a chatbot that books calls, safely
description: A booking flow written as a small state machine, so the assistant asks for what is missing and cannot book anything it should not.
date: '2026-12-26'
status: published
image: /images/blog/photo-chatbot.jpg
tags:
  - Assistants
  - Product
---

The assistant on this site can book a 30-minute call with me. It asks for a time, a name, an email and a topic, then confirms. This is how I built it so it stays predictable.

![The booking conversation as a state machine from when, to name, email, topic and confirm](/images/blog/chat-booking-flow.svg)

## A state machine, not a free-form model

A language model is great at open questions and risky for anything that changes data. So booking does not use one. It is a small state machine: when, name, email, topic, confirm. Each reply fills in whatever it can find and asks for the next missing piece, in any order.

```mermaid
stateDiagram-v2
    [*] --> AskDay
    AskDay --> AskTime: day understood
    AskTime --> AskEmail: slot is free
    AskTime --> AskDay: slot taken, offer others
    AskEmail --> Confirm: email looks valid
    Confirm --> Booked: visitor says yes
    Confirm --> AskDay: visitor changes mind
    Booked --> [*]
```

## Check the real calendar every time

Offered times come from the same calendar the booking form uses. The chosen slot is checked again at the moment of booking, so two people cannot take the same time.

```mermaid
sequenceDiagram
    participant V as Visitor
    participant B as Chatbot
    participant C as Calendar
    V->>B: Can we do Thursday at 4?
    B->>C: Is Thursday 16:00 free?
    C-->>B: Yes
    B->>V: Thursday 16:00 works. Book it?
    V->>B: Yes
    B->>C: Create the booking
    C-->>B: Saved, with a Meet link
    B->>V: Booked. Check your inbox.
```

## Memory that belongs to one chat

The booking state lives with the conversation. If you cancel, it only works for a call booked in the same chat. A new chat, a reload or a different visitor starts with no memory of any booking, so nobody can cancel someone else's call by asking.

## Cancel with a confirmation

Cancelling asks first. After a yes, the slot is freed and both of us get an email. The confirmation email has a cancel link that works the same way, with its own confirmation page.

The pattern is simple: let the model talk, and let plain code decide what is allowed to happen.
