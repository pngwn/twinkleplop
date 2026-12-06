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
