This text sits before the module, so SANY reads none of it: IF x THEN y.

------------------------------ MODULE Counter ------------------------------
EXTENDS Naturals, Sequences, TLC

CONSTANTS Procs, Limit
VARIABLES count, pc, log

vars == <<count, pc, log>>

ASSUME Limit \in Nat /\ Procs # {}

----------------------------------------------------------------------------

Init ==
    /\ count = [p \in Procs |-> 0]
    /\ pc = [p \in Procs |-> "ready"]
    /\ log = <<>>

Bump(p) ==
    /\ pc[p] = "ready"
    /\ count' = [count EXCEPT ![p] = @ + 1]
    /\ pc' = [pc EXCEPT ![p] = IF count[p] + 1 >= Limit THEN "done" ELSE @]
    /\ log' = Append(log, [proc |-> p, at |-> count[p]])

Total == LET Sum[S \in SUBSET Procs] ==
                 IF S = {} THEN 0
                 ELSE LET q == CHOOSE x \in S : TRUE
                      IN  count[q] + Sum[S \ {q}]
         IN  Sum[Procs]

Status(p) == CASE count[p] = 0 -> "idle"
               [] count[p] < Limit -> "busy"
               [] OTHER -> "done"

Next == \E p \in Procs : Bump(p)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)
Live == \A p \in Procs : <>(pc[p] = "done") /\ (pc[p] = "ready" ~> pc[p] = "done")

a \oplus b == (a + b) % Limit
x^+ == x
f ++ g == f \o g

TypeOK ==
    /\ count \in [Procs -> 0..Limit]
    /\ DOMAIN log \subseteq Nat
    /\ \A i \in 1..Len(log) : log[i].proc \in Procs

Sorted == INSTANCE Sorting WITH Seq <- log
SortedOK == Sorted!IsSorted(log)
Merge == [x \in {1, 2} |-> x] @@ (3 :> 4)
Pairs == {<<a, b>> \in Procs \X Procs : a /= b}
Rec == [proc : Procs, at : Nat]
THEOREM Spec => []TypeOK

---- MODULE Inner ----
Hidden == UNCHANGED vars /\ ENABLED Next /\ SF_<<count>>(Next)
====
Outer == LAMBDA x : x + 1
=============================================================================
\* Modification History
This text after the module is not read either: LET a == 1 IN a
