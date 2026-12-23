# Animation timings

Cards loop every 12 s unless noted. Staggers are written as keyframe offsets, not animation-delay, so loops stay in sync.

| Animation | Duration | Delay or stagger | Easing |
|---|---|---|---|
| Square pop and text fade | 0.36 s | steps from 0.06 s | ease-out |
| Radar shape grow | about 1.9 s | starts at 0.6 s | ease-out |
| Radar scanner | 0.48 s per spoke | starts at 4.6 s | linear |
| Header squares flying in | 1.9 s | up to 1.2 s | ease-out |
| Process runner | 12 s path | none | ease-in-out |
| Timer drops (Motion spring) | 0.9 s | 0.07 s steps | sampled spring |
| Tool feed (3 s loop) | 3 s | 1 s steps | ease-in-out |
| Fox breathing (3 s loop) | 3 s | none | ease-in-out |
| Closed, Reworked, Merged | 12 s | cuts at 0.5, 2.6, 4.8 s | step-end |

With reduced motion on, every card shows its finished state.
