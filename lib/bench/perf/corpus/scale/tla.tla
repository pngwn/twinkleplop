\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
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


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====
