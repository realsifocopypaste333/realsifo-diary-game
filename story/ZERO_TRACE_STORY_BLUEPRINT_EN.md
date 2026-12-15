# IDOL PINGUIN: ZERO TRACE — Original English Story Blueprint

## Genre and promise

An original character-led cyber-thriller / science-fiction mystery with friendship, emotional intimacy, ethically responsible digital investigation and a carefully earned reveal. It borrows no protected story, character, dialogue, artwork, logo, UI layout or music from ANONYMOUS;CODE.

**Audience and language:** English, teen/adult audience, non-graphic. The principal speaking cast are university-age adults. Every player-facing line, menu, subtitle, voice, tutorial and credit is English.

## Central mystery

At 00:13, Shila receives a short video message from her own creator account. It appears to have been published seven minutes before she recorded it. The clip contains a detail that has not happened yet: a stage light failing during the next day's campus showcase. Her friends discover that copies of the clip have different timestamps, and that an account session Shila does not recognise was active during the same window.

The mystery appears impossible, but it is built from ordinary mechanisms used in a sophisticated and ethically questionable way: local drafts, offline upload queues, device clock drift, time-zone conversion, replayed sync events, cached previews, and an exposed account session. The apparent future signal is a deliberately misleading presentation of a real privacy incident. The story rewards careful evidence handling, not reckless intrusion.

## Main cast and arcs

- **Shila:** creator and on-camera host. Starts by treating visibility as safety; learns that public attention is not the same as control over her own data.
- **Realsifo:** technically gifted systems thinker. Starts by solving problems for people; learns to ask permission, explain trade-offs and share control.
- **Silvia:** methodical privacy and security researcher. Starts cautious to the point of isolation; learns that good security needs communication, empathy and collective action.
- **Handoko:** audio/visual tinkerer and comedian. His jokes conceal a fear of being useless when friends are in danger; he learns to become dependable without taking over.
- **Idol Penguin:** a distinct, non-human penguin mascot designed by the group. It appears in stage graphics, stickers, tiny animated interludes and visual chapter transitions, never as a substitute for a human speaker.

## 24-chapter story map

### Act I — The impossible upload

1. **THE LAST FRAME** — During a late-night rehearsal, Shila receives a clip from her own account. It shows the empty stage and a broken light that has not failed yet. She chooses whether to share it, save it privately or ask a friend before reacting.
2. **00:13** — A scheduled post appears in Shila's creator dashboard with a timestamp that looks impossible. The group records what they can see without reposting private material.
3. **THE WRONG CLOCK** — The four friends compare phone, laptop and server times. A scene introduces time zones, clock drift and why timestamps from separate systems cannot be compared carelessly.
4. **FOUR WITNESSES** — The group meets in the media lab. Each person remembers a different part of the rehearsal. Their accounts are not identical, but none is dismissed.
5. **SESSION UNKNOWN** — Shila finds an unfamiliar active session. Silvia explains account session lists, sign-out-all-devices, MFA and recovery codes. The player chooses the safest first response.
6. **THE FIRST HASH** — Realsifo makes two safe copies of the clip and compares checksums. The story explains file integrity and why a hash does not prove who created a file.

### Act II — Signals and shadows

7. **LOCAL ADDRESS** — In a consent-based lab, the friends inspect their own test machine's network interfaces. The player learns what a private IP address does and does not reveal.
8. **THE QUIET LOG** — They review a prepared, sanitised system log from a teaching machine. They distinguish service events, authentication records and application logs without exposing another person's data.
9. **CLOCK SKEW** — A clock synchronisation test shows that a device was minutes out of sync. The group learns that a timestamp is evidence only when its source and clock are understood.
10. **THE SIGNED NOTE** — Silvia checks a signed project note and explains public-key verification. The signature proves which key signed the note, not whether every claim inside it is true.
11. **A SECOND SHILA** — A second version of the clip appears in a local cache. Its subtitle layer differs. The player must compare evidence without treating a visual similarity as proof.
12. **RECOVERY WINDOW** — Shila revokes the unknown session, reviews recovery options and contacts the service's official support channel. The mystery now has a real security incident at its centre.

### Act III — The system behind the signal

13. **THE MIRROR ROOM** — Handoko maps a benign test upload through a local staging environment. The friends discuss caches, proxies and the difference between a stored preview and the source file.
14. **NO ONE OWNS THE SCREEN** — Shila struggles with the fear that a private moment may already be public. Realsifo learns to listen instead of proposing fixes immediately.
15. **THE KEYBOARD IS NOT A WEAPON** — The group builds a contained Debian GNU/Linux practice environment. Permissions, package provenance and safe testing are explained; no real account or campus server is probed.
16. **THE LOST QUEUE** — An offline draft queue contains an old upload job. The friends find that the queue's retry metadata and the laptop's clock disagree.
17. **A CLEAN CHECKOUT** — A Git history exercise reveals that an old export was regenerated from a previous commit. The group learns to inspect history and compare known-good revisions rather than delete evidence.
18. **THE FOURTH COPY** — Audio waveform, subtitle timing and file hashes show that the supposedly future clip was assembled from an older rehearsal export and a later stage-light test.

### Act IV — The human truth

19. **THE PERSON WHO WAITED** — The group identifies the source of the misleading timeline: an abandoned scheduling experiment, a delayed local sync queue and an attempt to hide an accidental session exposure. The evidence shows what happened but does not justify public accusation.
20. **THE PRIVATE MESSAGE** — A person involved explains the pressure that led them to conceal the mistake. Shila must decide whether to confront them privately, request a mediated review or use the documented disclosure route.
21. **RESPONSIBLE DISCLOSURE** — Silvia leads a fact-based report: impact, reproducible safe evidence, affected accounts, mitigation and remediation. The story teaches why vulnerability reporting must minimise harm.
22. **RECONCILIATION** — The campus service owner confirms the root cause and a fix. The group restores the correct timeline using trusted records and clearly marks uncertain evidence.
23. **THE IDOL PINGUIN BROADCAST** — The friends turn their work into an accessible campaign about privacy, backups, signatures, consent and free software. Their relationships have changed.
24. **ZERO TRACE** — A final choice determines how the truth is shared, what private footage stays private and how the group moves forward. The central technical mystery resolves consistently in every ending.

## Meaningful endings

- **ENDING A — OPEN SIGNAL:** the group publishes a redacted incident report and a practical guide. The truth is public, but private footage and personal details remain protected.
- **ENDING B — QUIET REPAIR:** the group supports a private remediation and a transparent campus audit. The public story is smaller; the personal trust between characters is strongest.
- **ENDING C — COMMON GROUND:** the group creates a student-run digital safety and Free Software community. Evidence is preserved, responsible disclosure is acknowledged and the mascot becomes the symbol of a sustained community effort.

The canonical technical explanation does not change between endings. Choices affect consent, trust, evidence preservation and the form of public accountability.

## Narrative rules

- No supernatural-looking computer ability is explained by an invented command.
- No character is asked to expose passwords, authentication tokens, private messages or another person's files.
- Any terminal interaction is a safe, locally simulated teaching activity or an explicit exercise in a controlled lab.
- All technical claims must be source-checked against the upstream project/manual and actual Debian Testing command behaviour.
- The player is never rewarded for doxxing, credential theft, bypassing access controls or publishing private media.
- Every character gets at least one decisive action and one emotionally vulnerable scene.
- Every chapter has a scene ID, stable dialogue-line IDs, cast IDs, camera plan, lighting cue, music cue, SFX cue and voice/viseme manifest.
