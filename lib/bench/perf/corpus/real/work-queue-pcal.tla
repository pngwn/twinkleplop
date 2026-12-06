--------------------------- MODULE WorkQueuePCal ---------------------------
(***************************************************************************)
(* A bounded work queue shared by producers and workers. Producers put    *)
(* jobs on the queue and block while it is full; workers take jobs, may    *)
(* fail them, and put a failed job back at most MaxTries times before it  *)
(* is parked as dead. The algorithm is written in PlusCal and the         *)
(* translation below it is what the model checker reads.                  *)
(***************************************************************************)
EXTENDS Naturals, Sequences, FiniteSets, TLC

CONSTANTS Producers, Workers, Jobs, Capacity, MaxTries

ASSUME /\ Capacity \in Nat \ {0}
       /\ MaxTries \in Nat \ {0}
       /\ Producers \cap Workers = {}

(* --algorithm WorkQueue
variables
    queue = << >>,
    tries = [j \in Jobs |-> 0],
    done = {},
    dead = {},
    unsent = Jobs;

define
    Full == Len(queue) >= Capacity
    Settled == done \cup dead
    InFlight == { queue[i].job : i \in 1..Len(queue) }
    QueueOK == Len(queue) <= Capacity
    NoLostJob == Jobs = unsent \cup InFlight \cup Settled \cup
                        { j \in Jobs : tries[j] > 0 }
end define;

macro enqueue(job) begin
    await ~Full;
    queue := Append(queue, [job |-> job, try |-> tries[job]]);
end macro;

procedure retry(job)
variables left = MaxTries - tries[job];
begin
  Check:
    if left > 0 then
        tries[job] := tries[job] + 1;
      Requeue:
        enqueue(job);
    else
        dead := dead \cup {job};
    end if;
  Back:
    return;
end procedure;

fair process producer \in Producers
variables mine = {};
begin
  Pick:
    while unsent # {} do
        with j \in unsent do
            mine := mine \cup {j};
            unsent := unsent \ {j};
        end with;
      Put:
        with j \in mine do
            enqueue(j);
            mine := mine \ {j};
        end with;
    end while;
end process;

fair process worker \in Workers
variables current = << >>;
begin
  Take:
    while TRUE do
        await queue # << >>;
        current := Head(queue);
        queue := Tail(queue);
      Run:
        either
            done := done \cup {current.job};
        or
            call retry(current.job);
        end either;
      Clear:
        current := << >>;
    end while;
end process;

end algorithm; *)
\* BEGIN TRANSLATION (chksum(pcal) = "a41f20c7" /\ chksum(tla) = "5e2b19d0")
\* Process variable mine of process producer is one per producer.
VARIABLES queue, tries, done, dead, unsent, pc, stack

(* define statement *)
Full == Len(queue) >= Capacity
Settled == done \cup dead
InFlight == { queue[i].job : i \in 1..Len(queue) }
QueueOK == Len(queue) <= Capacity
NoLostJob == Jobs = unsent \cup InFlight \cup Settled \cup
                    { j \in Jobs : tries[j] > 0 }

VARIABLES job, left, mine, current

vars == << queue, tries, done, dead, unsent, pc, stack, job, left, mine,
           current >>

ProcSet == (Producers) \cup (Workers)

Init == (* Global variables *)
        /\ queue = << >>
        /\ tries = [j \in Jobs |-> 0]
        /\ done = {}
        /\ dead = {}
        /\ unsent = Jobs
        (* Procedure retry *)
        /\ job = [ self \in ProcSet |-> defaultInitValue]
        /\ left = [ self \in ProcSet |-> MaxTries - tries[job[self]]]
        (* Process producer *)
        /\ mine = [self \in Producers |-> {}]
        (* Process worker *)
        /\ current = [self \in Workers |-> << >>]
        /\ stack = [self \in ProcSet |-> << >>]
        /\ pc = [self \in ProcSet |-> CASE self \in Producers -> "Pick"
                                        [] self \in Workers -> "Take"]

Check(self) == /\ pc[self] = "Check"
               /\ IF left[self] > 0
                     THEN /\ tries' = [tries EXCEPT ![job[self]] = tries[job[self]] + 1]
                          /\ pc' = [pc EXCEPT ![self] = "Requeue"]
                          /\ dead' = dead
                     ELSE /\ dead' = (dead \cup {job[self]})
                          /\ pc' = [pc EXCEPT ![self] = "Back"]
                          /\ tries' = tries
               /\ UNCHANGED << queue, done, unsent, stack, job, left, mine,
                               current >>

Requeue(self) == /\ pc[self] = "Requeue"
                 /\ ~Full
                 /\ queue' = Append(queue, [job |-> job[self], try |-> tries[job[self]]])
                 /\ pc' = [pc EXCEPT ![self] = "Back"]
                 /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                                 mine, current >>

Back(self) == /\ pc[self] = "Back"
              /\ pc' = [pc EXCEPT ![self] = Head(stack[self]).pc]
              /\ left' = [left EXCEPT ![self] = Head(stack[self]).left]
              /\ job' = [job EXCEPT ![self] = Head(stack[self]).job]
              /\ stack' = [stack EXCEPT ![self] = Tail(stack[self])]
              /\ UNCHANGED << queue, tries, done, dead, unsent, mine, current >>

retry(self) == Check(self) \/ Requeue(self) \/ Back(self)

Pick(self) == /\ pc[self] = "Pick"
              /\ IF unsent # {}
                    THEN /\ \E j \in unsent:
                              /\ mine' = [mine EXCEPT ![self] = mine[self] \cup {j}]
                              /\ unsent' = unsent \ {j}
                         /\ pc' = [pc EXCEPT ![self] = "Put"]
                    ELSE /\ pc' = [pc EXCEPT ![self] = "Done"]
                         /\ UNCHANGED << unsent, mine >>
              /\ UNCHANGED << queue, tries, done, dead, stack, job, left,
                              current >>

Put(self) == /\ pc[self] = "Put"
             /\ \E j \in mine[self]:
                  /\ ~Full
                  /\ queue' = Append(queue, [job |-> j, try |-> tries[j]])
                  /\ mine' = [mine EXCEPT ![self] = mine[self] \ {j}]
             /\ pc' = [pc EXCEPT ![self] = "Pick"]
             /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                             current >>

producer(self) == Pick(self) \/ Put(self)

Take(self) == /\ pc[self] = "Take"
              /\ queue # << >>
              /\ current' = [current EXCEPT ![self] = Head(queue)]
              /\ queue' = Tail(queue)
              /\ pc' = [pc EXCEPT ![self] = "Run"]
              /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                              mine >>

Run(self) == /\ pc[self] = "Run"
             /\ \/ /\ done' = (done \cup {current[self].job})
                   /\ pc' = [pc EXCEPT ![self] = "Clear"]
                   /\ UNCHANGED <<stack, job, left>>
                \/ /\ /\ job' = [job EXCEPT ![self] = current[self].job]
                      /\ stack' = [stack EXCEPT ![self] = << [ procedure |->  "retry",
                                                               pc        |->  "Clear",
                                                               left      |->  left[self],
                                                               job       |->  job[self] ] >>
                                                           \o stack[self]]
                   /\ left' = [left EXCEPT ![self] = MaxTries - tries[job'[self]]]
                   /\ pc' = [pc EXCEPT ![self] = "Check"]
                   /\ done' = done
             /\ UNCHANGED << queue, tries, dead, unsent, mine, current >>

Clear(self) == /\ pc[self] = "Clear"
               /\ current' = [current EXCEPT ![self] = << >>]
               /\ pc' = [pc EXCEPT ![self] = "Take"]
               /\ UNCHANGED << queue, tries, done, dead, unsent, stack, job,
                               left, mine >>

worker(self) == Take(self) \/ Run(self) \/ Clear(self)

(* Allow infinite stuttering to prevent deadlock on termination. *)
Terminating == /\ \A self \in ProcSet: pc[self] = "Done"
               /\ UNCHANGED vars

Next == (\E self \in ProcSet: retry(self))
           \/ (\E self \in Producers: producer(self))
           \/ (\E self \in Workers: worker(self))
           \/ Terminating

Spec == /\ Init /\ [][Next]_vars
        /\ \A self \in Producers : WF_vars(producer(self))
        /\ \A self \in Workers : WF_vars(worker(self)) /\ WF_vars(retry(self))

\* END TRANSLATION

-----------------------------------------------------------------------------
(***************************************************************************)
(* Every job is settled in the end, and a job is never both done and dead. *)
(***************************************************************************)
AllSettled == <>(Settled = Jobs)

Disjoint == done \cap dead = {}

TriesBounded == \A j \in Jobs : tries[j] <= MaxTries

StateConstraint == Len(queue) <= Capacity /\ \A j \in Jobs : tries[j] < 4

=============================================================================
