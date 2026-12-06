\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1
