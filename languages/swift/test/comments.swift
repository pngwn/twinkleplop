#!/usr/bin/env swift
// a line comment
/* a block /* with a nested */ comment */
/**/
/// Returns the plot that grows best.
///
/// - Parameters:
///   - plots: The plots to compare.
///   - season: When to compare them.
/// - Parameter limit: The most to look at.
/// - Returns: The best plot, or `nil`.
/// - Throws: `PlotError.full` when no row is free.
/// - Note: Runs in linear time.
func best(_ plots: [Plot], season: Season, limit: Int) throws -> Plot? { nil }

/**
 * A block doc comment.
 * - Parameter x: a value /* nested */ here
 * - Returns: twice `x`
 */
func twice(_ x: Int) -> Int { x * 2 }

// MARK: - Section
