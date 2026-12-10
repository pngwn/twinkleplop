expected_value = :ok
case event
in { type: "click", x: Integer => x, y: }
  handle(x, y)
in [first, *rest] if rest.any?
  first
in String | Symbol => key
  key
in ^expected_value
  :pinned
in { user: { name: String => name } }
  name
in nil
  :none
else
  raise NoMatchingPatternError
end

config => { host:, port: }
result = data in { status: 200 }
value = case n
        in 0 then :zero
        in Integer if n.positive? then :positive
        end
