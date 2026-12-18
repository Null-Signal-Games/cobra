# frozen_string_literal: true

module PairingStrategies
  class SingleElim < Base # rubocop:disable Style/Documentation
    def pair!
      bracket.new(stage).pair(round.number).each do |pairing|
        round.pairings.create(
          tournament: round.tournament,
          stage: round.stage,
          player1: pairing[:player1],
          player2: pairing[:player2],
          table_number: pairing[:table_number],
          side: SideDeterminer.determine_sides(pairing[:player1], pairing[:player2], stage, random:)
        )
      end
    end

    private

    def bracket
      Bracket::Factory.bracket_for stage.players.count, single_elim: true
    end
  end
end
