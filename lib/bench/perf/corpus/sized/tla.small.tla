\* ---- unit 1 ----
------------------------------- MODULE Counter -------------------------------
EXTENDS Naturals, Sequences, TLC
CONSTANTS N, Procs
VARIABLES count, log

(* a counter that each process bumps; (* comments nest *) *)
vars == <<count, log>>

Max(a, b) == IF a > b THEN a ELSE b
a \oplus b == (a + b) % 16
f[n \in 0..N] == IF n = 0 THEN 1 ELSE n * f[n - 1]

Init == /\ count = 0
        /\ log = << >>

Bump(p) == /\ count < N
           /\ count' = count + 1
           /\ log' = Append(log, [proc |-> p, at |-> count, ok |-> TRUE])

Next == \E p \in Procs : Bump(p)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

TypeOK == count \in 0..N /\ \A i \in DOMAIN log : log[i].at \in Nat
Masks == <<\b1010, \o17, \hFF, 3.25>>
Note == "counts \"up\" only" \* a line comment
Sym == ∀ x ∈ 1..3 : x ≤ 3 ∧ x ≠ 0

THEOREM Safety == Spec => []TypeOK
<1>1. Init => TypeOK
  BY DEF Init, TypeOK
<1>. QED BY <1>1, PTL DEF Spec

(* --fair algorithm Ticker {
  variables ticks = 0;
  {
    tick: while (ticks < N) { ticks := ticks + 1 }
  }
} *)
=============================================================================
