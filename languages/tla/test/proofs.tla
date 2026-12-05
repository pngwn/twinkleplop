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
