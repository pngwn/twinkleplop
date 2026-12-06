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


\* ---- unit 2 ----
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


\* ---- unit 3 ----
\* From tlaplus/Examples at efba04f0, specifications/ewd998/EWD998PCal.tla.
\* Copyright (c) 2016 The TLA+ project and other contributors. MIT License.
------------------------------- MODULE EWD998PCal -------------------------------
(***************************************************************************)
(* TLA+ specification of an algorithm for distributed termination          *)
(* detection on a ring, due to Shmuel Safra, published as EWD 998:         *)
(* Shmuel Safra's version of termination detection.                        *)
(* https://www.cs.utexas.edu/users/EWD/ewd09xx/EWD998.PDF                  *)
(***************************************************************************)
EXTENDS Integers, Bags, BagsExt

CONSTANT N
ASSUME NAssumption == N \in Nat \ {0} \* At least one node.

Node == 0 .. N-1

Initiator == 0 \* Any node can be the initiator; 0 has just been conveniently choosen to simplify the definition of token initiation.

(********
--algorithm ewd998 {

  variables
    (*
        Although we know the relationship between the counter and network, modeling network as a set of messages would be too cumbersome.
        We have two alternatives for modeling the network: as a bag of messages or as a sequence of messages. Although modeling it as a
        sequence may seem more intuitive, we do not require its ordering properties for our purposes. Therefore, we have decided to use a
        bag to represent the network. It's worth noting that Distributed Plucal refers to this concept as a "channel".
    *)
    network = [n \in Node |-> IF n = Initiator THEN SetToBag({[type|-> "tok", q |-> 0, color |-> "black"]}) ELSE EmptyBag];

  define {
    (*
      The passMsg operator is not implementable -at least not without using extra synchronization- because it atomically reads a message
      from the nic's in-buffer and writes to its out-buffer!
    *)
    passMsg(net, from, oldMsg, to, newMsg) == [ net EXCEPT ![from] = BagRemove(@, oldMsg), ![to] = BagAdd(@, newMsg) ]
    sendMsg(net, to, msg) == [ net EXCEPT ![to] = BagAdd(@, msg) ]
    dropMsg(net, to, msg) == [ net EXCEPT ![to] = BagRemove(@, msg) ]
    pendingMsgs(net, rcv) == DOMAIN net[rcv]
  }

  fair process (node \in Node) 
    variables active \in BOOLEAN, color = "black", counter = 0;
  {
l:  while (TRUE) {

      either { \* send some payload message to some other node.
        when active;
        with (to \in Node \ {self}) {
          network := sendMsg(network, to, [type|-> "pl"]);
        };
        counter := counter + 1

      } or { \* receive a payload message. Reactivates the node.
        with (msg \in pendingMsgs(network, self)) {
            when msg.type = "pl";
            counter := counter - 1;
            active := TRUE;
            color := "black";
            network := dropMsg(network, self, msg)
        }

      } or { \* terminate the current node.
        active := FALSE

      } or { \* pass the token to the next node.
        when self # Initiator;
        with (tok \in pendingMsgs(network, self)) {
            when tok.type = "tok" /\ ~active;
            network := passMsg(network, self, tok, self-1, [type|-> "tok", q |-> tok.q + counter, color |-> (IF color = "black" THEN "black" ELSE tok.color)]);
            color := "white";
        }

      } or { \* Initiate token.
        when self = Initiator;
        with (tok \in pendingMsgs(network, self)) {
            when tok.type = "tok" /\ (color = "black" \/ tok.q + counter # 0 \/ tok.color = "black");
            network := passMsg(network, self, tok, N-1, [type|-> "tok", q |-> 0, color |-> "white"]);
            color := "white";
        }
      }
    }
  }
}
********)
\* BEGIN TRANSLATION (chksum(pcal) = "4d658e04" /\ chksum(tla) = "530581e3")
VARIABLE network

(* define statement *)
passMsg(net, from, oldMsg, to, newMsg) == [ net EXCEPT ![from] = BagRemove(@, oldMsg), ![to] = BagAdd(@, newMsg) ]
sendMsg(net, to, msg) == [ net EXCEPT ![to] = BagAdd(@, msg) ]
dropMsg(net, to, msg) == [ net EXCEPT ![to] = BagRemove(@, msg) ]
pendingMsgs(net, rcv) == DOMAIN net[rcv]

VARIABLES active, color, counter

vars == << network, active, color, counter >>

ProcSet == (Node)

Init == (* Global variables *)
        /\ network = [n \in Node |-> IF n = Initiator THEN SetToBag({[type|-> "tok", q |-> 0, color |-> "black"]}) ELSE EmptyBag]
        (* Process node *)
        /\ active \in [Node -> BOOLEAN]
        /\ color = [self \in Node |-> "black"]
        /\ counter = [self \in Node |-> 0]

node(self) == \/ /\ active[self]
                 /\ \E to \in Node \ {self}:
                      network' = sendMsg(network, to, [type|-> "pl"])
                 /\ counter' = [counter EXCEPT ![self] = counter[self] + 1]
                 /\ UNCHANGED <<active, color>>
              \/ /\ \E msg \in pendingMsgs(network, self):
                      /\ msg.type = "pl"
                      /\ counter' = [counter EXCEPT ![self] = counter[self] - 1]
                      /\ active' = [active EXCEPT ![self] = TRUE]
                      /\ color' = [color EXCEPT ![self] = "black"]
                      /\ network' = dropMsg(network, self, msg)
              \/ /\ active' = [active EXCEPT ![self] = FALSE]
                 /\ UNCHANGED <<network, color, counter>>
              \/ /\ self # Initiator
                 /\ \E tok \in pendingMsgs(network, self):
                      /\ tok.type = "tok" /\ ~active[self]
                      /\ network' = passMsg(network, self, tok, self-1, [type|-> "tok", q |-> tok.q + counter[self], color |-> (IF color[self] = "black" THEN "black" ELSE tok.color)])
                      /\ color' = [color EXCEPT ![self] = "white"]
                 /\ UNCHANGED <<active, counter>>
              \/ /\ self = Initiator
                 /\ \E tok \in pendingMsgs(network, self):
                      /\ tok.type = "tok" /\ (color[self] = "black" \/ tok.q + counter[self] # 0 \/ tok.color = "black")
                      /\ network' = passMsg(network, self, tok, N-1, [type|-> "tok", q |-> 0, color |-> "white"])
                      /\ color' = [color EXCEPT ![self] = "white"]
                 /\ UNCHANGED <<active, counter>>

Next == (\E self \in Node: node(self))

Spec == /\ Init /\ [][Next]_vars
        /\ \A self \in Node : WF_vars(node(self))

\* END TRANSLATION 

-----------------------------------------------------------------------------

token ==
    LET tpos == CHOOSE i \in Node : \E m \in DOMAIN network[i]: m.type = "tok"
        tok == CHOOSE m \in DOMAIN network[tpos] : m.type = "tok"
    IN [pos |-> tpos, q |-> tok.q, color |-> tok.color]

pending ==
    [n \in Node |-> IF [type|->"pl"] \in DOMAIN network[n] THEN network[n][[type|->"pl"]] ELSE 0]

EWD998 == INSTANCE EWD998

EWD998Spec == EWD998!Init /\ [][EWD998!Next]_EWD998!vars \* Not checking liveness because we cannot easily define fairness for what ewd998 calls system actions.

THEOREM Spec => EWD998Spec

-----------------------------------------------------------------------------

Alias ==
    [
        network |-> network,
        active |-> active,
        color |-> color,
        counter |-> counter,
        token |-> token,
        pending |-> pending
    ]

StateConstraint ==
    \A i \in DOMAIN counter : counter[i] < 3

=============================================================================
