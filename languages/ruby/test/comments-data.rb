# a comment with "quotes" and #{braces}
value = 1 # trailing comment

=begin
block comment
  def not_code
=end

=begin with words after
still a comment
=end trailing words
after = 2
puts DATA.read

__END__
raw data, not code: def class "unclosed
