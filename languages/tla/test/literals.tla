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
