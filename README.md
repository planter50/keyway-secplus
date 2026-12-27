# Keyway

A free, interactive study guide for the **CompTIA Security+** exam. It is built for the new **SY0-801** exam, which started on November 17, 2026, and also covers what only **SY0-701** asks.

**Open it: https://planter50.github.io/keyway-secplus/**

- **54 lessons** in nine units, from the CIA triad to audits. Notes mark what is new in SY0-801 and what only SY0-701 asks.
- **568 written questions**, many with logs, rules or settings to read, and **99 question makers** that build new ones every time.
- **Glossary** with 871 words and abbreviations in plain English. Tap a dotted word in any lesson to see what it means, save words, or quiz yourself on them.
- **A hands-on lab** for the performance-based questions: fix a firewall, search a small SIEM, read suspicious email, check certificates, plan a recovery, and more.
- **22 investigations** from the job, **flashcards** with spaced review, and a timed night shift at the alert desk.
- **Practice exam:** 90 questions in 90 minutes, as on the real exam, or a 45-question version. Choose SY0-801 or SY0-701 and get the right mix. Flags, a calculator, a review at the end and an estimated score on the 100 to 900 scale.
- Reference pages for ports, controls, encryption, logins, wireless, tools, formulas, agreements, laws and playbooks.
- Works offline after the first visit. No sign-up, ads or tracking. Progress stays in your browser.

Keyway is a study aid. It is not connected to or endorsed by CompTIA, and it contains no real exam questions. CompTIA and Security+ are trademarks of CompTIA. Facts were checked in December 2026, and sources are listed in the site under Reference. All logs are made up, and use addresses and names that are reserved for teaching. Attacks are shown so that you can recognize and stop them.

## Android test app

A test build for Android 7 or newer is on the [releases page](https://github.com/planter50/keyway-secplus/releases/tag/android-test).

## Run it on your computer

There is no build step.

    python3 -m http.server 8000

Then open http://localhost:8000.

## Edit the content

Everything you study is plain text in `data/`.

- `data/lessons/u1.txt` to `u9.txt`: lessons. A line that begins with `^^ ` is new in SY0-801, and one that begins with `^ ` is only on SY0-701
- `data/questions/q1.txt` to `q11.txt`: questions
- `data/glossary.txt`: `Term [how to say it] :: meaning`
- `data/cards.txt`, `data/cases.txt`, `data/ref.txt`: flashcards, investigations and reference pages

A question looks like this. The first word is the exam area (`gc`, `tv`, `ar`, `op`, `pm`) and the level (1 recall, 2 interpret, 3 problem-solving). `=` marks the right answer, `-` a wrong one and `:` the explanation. Lines that begin with a backtick and a space are shown as a log.

    ar3 What does this security group rule mean?
    ` allow  tcp  3389  from 0.0.0.0/0
    = Remote desktop is open to the whole internet
    - Remote desktop is blocked for all users
    - Only one address may use remote desktop
    - All ports are open to the inside network
    : `0.0.0.0/0` means everybody.

After a change, run the checks:

    node tests/validate.mjs

Found a mistake? Please [open an issue](https://github.com/planter50/keyway-secplus/issues/new).

Fonts: Archivo and JetBrains Mono, under the SIL Open Font License (see `fonts/LICENSES.txt`).
