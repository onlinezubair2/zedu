# P0.13 End-to-End Simulation

**Not executed.**

The end-to-end simulation (image → registration → geometry validation → E2 adapter → result contract) requires:
- accepted registration or a valid homography,
- an independent ADM geometry authority,
- a validated browser adapter.

Registration is partial (10°/15° marker loss), the ADM authority is absent, and the browser matrix is incomplete. Running end-to-end would therefore not validate the intended chain.

No production persistence or student records were touched.
