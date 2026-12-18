# frozen_string_literal: true

RSpec.describe PairingStrategies::SingleSidedSwiss do
  let(:pairer) { described_class.new(round, Random.new(1234)) }
  let(:round) { create(:round, number: 1, tournament:, stage:) }
  let(:stage) { tournament.current_stage }
  let(:tournament) { create(:tournament, swiss_format: :single_sided) }
  let(:nil_player) { NilPlayer.new }

  before do
    allow(NilPlayer).to receive(:new).and_return(nil_player)
  end

  describe '.points_weight' do
    let(:player1) { create(:player) }
    let(:player2) { create(:player) }

    context 'with no games played' do
      it 'returns 0' do
        expect(described_class.points_weight(player1.points, player2.points)).to eq(0)
      end
    end

    context 'with a point difference' do
      before do
        create(:pairing, player1:, score1: 3, score2: 0)
      end

      it 'returns a small number' do
        expect(described_class.points_weight(player1.points, player2.points)).to eq(9)
      end
    end

    context 'with a larger point difference' do
      before do
        create(:pairing, player1:, score1: 3, score2: 0)
        create(:pairing, player1:, score1: 3, score2: 0)
        create(:pairing, player1:, score1: 0, score2: 3)
      end

      it 'returns a slightly bigger small number' do
        expect(described_class.points_weight(player1.points, player2.points)).to eq(36)
      end
    end

    context 'with a tied points value' do
      before do
        create(:pairing, player1:, score1: 3, score2: 0)
        create(:pairing, player1: player2, score1: 3, score2: 0)
      end

      it 'returns 0' do
        expect(described_class.points_weight(player1.points, player2.points)).to eq(0)
      end
    end
  end

  describe '.side_bias_weight' do
    let(:player1) { create(:player) }
    let(:player2) { create(:player) }

    context 'with no games played' do
      it 'returns 0' do
        expect(described_class.side_bias_weight(player1.side_bias, player2.side_bias)).to eq(1)
      end
    end

    context 'with same bias' do
      before do
        create(:pairing, :reported, player1:, side: :player1_is_corp)
        create(:pairing, :reported, player1: player2, side: :player1_is_corp)
      end

      it 'returns 0' do
        expect(described_class.side_bias_weight(player1.side_bias, player2.side_bias)).to eq(50)
      end
    end

    context 'with opposite bias' do
      before do
        create(:pairing, :reported, player1:, side: :player1_is_corp)
        create(:pairing, :reported, player1: player2, side: :player1_is_runner)
      end

      it 'returns positive number' do
        expect(described_class.side_bias_weight(player1.side_bias, player2.side_bias)).to eq(50)
      end
    end

    context 'with even more opposite bias' do
      before do
        create(:pairing, :reported, player1:, side: :player1_is_corp)
        create(:pairing, :reported, player1:, side: :player1_is_corp)

        create(:pairing, :reported, player1: player2, side: :player1_is_runner)
        create(:pairing, :reported, player1: player2, side: :player1_is_runner)
      end

      it 'returns more positive number' do
        expect(described_class.side_bias_weight(player1.side_bias, player2.side_bias)).to eq(2500)
      end
    end
  end

  describe '.rematch_bias_weight' do
    let(:player1) { create(:player) }
    let(:player2) { create(:player) }

    it 'returns no penalty with no previous matchup' do
      expect(described_class.rematch_bias_weight(false)).to eq(0)
    end

    it 'returns a penalty for a rematch' do
      expect(described_class.rematch_bias_weight(true)).to eq(5)
    end
  end

  describe '.preferred_player1_side' do
    let(:player1) { create(:player) }
    let(:player2) { create(:player) }

    it 'returns nil with no data' do
      expect(described_class.preferred_player1_side(player1.side_bias, player2.side_bias)).to be_nil
    end

    context 'when player 1 has corped many times' do
      before do
        create(:pairing, :reported, player1:, side: :player1_is_corp)
        create(:pairing, :reported, player1:, side: :player1_is_corp)
        create(:pairing, :reported, player1:, side: :player1_is_corp)
      end

      it 'returns :runner' do
        expect(described_class.preferred_player1_side(player1.side_bias, player2.side_bias)).to eq(:runner)
      end

      context 'and player 2 has corped once' do
        before do
          create(:pairing, :reported, player2:, side: :player1_is_runner)
        end

        it 'returns :runner' do
          expect(described_class.preferred_player1_side(player1.side_bias, player2.side_bias)).to eq(:runner)
        end
      end

      context 'and player 2 has corped even more times' do
        before do
          create(:pairing, :reported, player2:, side: :player1_is_runner)
          create(:pairing, :reported, player2:, side: :player1_is_runner)
          create(:pairing, :reported, player2:, side: :player1_is_runner)
          create(:pairing, :reported, player2:, side: :player1_is_runner)
        end

        it 'returns :corp' do
          expect(described_class.preferred_player1_side(player1.side_bias, player2.side_bias)).to eq(:corp)
        end
      end

      context 'and player 2 has corped the same amount' do
        before do
          create(:pairing, :reported, player2:, side: :player1_is_runner)
          create(:pairing, :reported, player2:, side: :player1_is_runner)
          create(:pairing, :reported, player2:, side: :player1_is_runner)
        end

        it 'returns nil' do
          expect(described_class.preferred_player1_side(player1.side_bias, player2.side_bias)).to be_nil
        end
      end
    end
  end

  describe '.potential_pairing_weight' do
    context 'when side bias would repeat the sides of a previous matchup' do
      # Player 1 has corped more, Player 2 has run more, so player 1 side bias is runner.
      # Player 1 and Player 2 already played and player 1 ran in that pairing.
      # This rules out an exact repeat pairing.
      # The only remaining option increases side bias for both players via side_bias_weight.
      # This is undesireable, but allowed.
      it 'allows the pairing with rematch and side-imbalance penalties' do
        player1 = PairingStrategies::PlainPlayer.new(1, 'Player 1', true, false, side_bias: 1)
        player2 = PairingStrategies::PlainPlayer.new(2, 'Player 2', true, false, side_bias: -1)
        player1.add_opponent(player2.id, 'runner')
        player2.add_opponent(player1.id, 'corp')

        expect(described_class.preferred_player1_side(player1.side_bias, player2.side_bias)).to eq(:runner)
        expect(described_class.legal_options(player1, player2)).to eq([true, false])

        # 1000 - (points 0 + rematch 5 + side bias 50**1)
        expect(described_class.potential_pairing_weight(player1, player2)).to eq(945)
      end
    end

    context 'when players have a large point differential' do
      # A 4-win gap (12 points) costs 144 in points weight.
      it 'still allows the pairing' do
        player1 = PairingStrategies::PlainPlayer.new(1, 'Player 1', true, false, points: 15, side_bias: 1)
        player2 = PairingStrategies::PlainPlayer.new(2, 'Player 2', true, false, points: 3, side_bias: -1)
        player1.add_opponent(player2.id, 'corp')
        player2.add_opponent(player1.id, 'runner')

        # 1000 - (points 144 + rematch 5 + side bias 50**0)
        expect(described_class.potential_pairing_weight(player1, player2)).to eq(850)
      end
    end
  end

  describe '.assign_side' do
    context 'when players have never played' do
      it 'selects randomly when there is no side bias' do
        player1 = PairingStrategies::PlainPlayer.new(1, 'Player 1', true, false)
        player2 = PairingStrategies::PlainPlayer.new(2, 'Player 2', true, false)
        expect(described_class.assign_side(player1, player2, random: Random.new(3578))).to be('runner')
      end

      it 'honors side preference for player1' do
        player1 = PairingStrategies::PlainPlayer.new(1, 'Player 1', true, false)
        player1.side_bias = 1 # Corp +1
        player2 = PairingStrategies::PlainPlayer.new(2, 'Player 2', true, false)
        expect(described_class.assign_side(player1, player2)).to be('runner')

        player1.side_bias = -1
        expect(described_class.assign_side(player1, player2)).to be('corp')
      end
    end

    context 'when players have played once' do
      it 'picks opposite side regardless of side balance' do
        player1 = PairingStrategies::PlainPlayer.new(1, 'Player 1', true, false)
        player2 = PairingStrategies::PlainPlayer.new(2, 'Player 2', true, false)

        player1.opponents[player2.id] = %w[runner]
        [-1, 0, 1].each do |side_bias|
          player1.side_bias = side_bias
          expect(described_class.assign_side(player1, player2)).to be('corp')
        end

        player1.opponents[player2.id] = %w[corp]
        [-1, 0, 1].each do |side_bias|
          player1.side_bias = side_bias
          expect(described_class.assign_side(player1, player2)).to be('runner')
        end
      end
    end

    context 'when players have played twice' do
      it 'returns nil' do
        player1 = PairingStrategies::PlainPlayer.new(1, 'Player 1', true, false)
        player2 = PairingStrategies::PlainPlayer.new(2, 'Player 2', true, false)
        player1.opponents[player2.id] = %w[corp runner]

        expect(described_class.assign_side(player1, player2)).to be_nil
      end
    end
  end

  describe '#pair!' do
    context '2 players, check pairing sides for second matchup' do
      %i[bob alice].each do |name|
        let!(name) do
          create(:player, name: name.to_s.humanize, tournament:)
        end
      end

      let(:round1) { create(:round, tournament:, stage:, number: 1, completed: true) }
      let(:round2) { create(:round, tournament:, stage:, number: 2) }
      let(:pairer) { described_class.new(round2) }

      before do
        create(:pairing, round: round1,
                         player1: bob, player2: alice,
                         score1: 3, score2: 0,
                         side: :player1_is_corp)
      end

      it 'round 2 has proper sides for second match' do
        pairer.pair!

        expect(round1.pairings.count).to eq(1)
        round2.reload
        expect(round2.pairings.count).to eq(1)
        p = round2.pairings.first
        if p.player1 == bob
          expect(p.side).to eq('player1_is_runner')
        else
          expect(p.side).to eq('player1_is_corp')
        end
      end
    end

    context '2 players, check pairing limits for round 3' do
      %i[bob alice].each do |name|
        let!(name) do
          create(:player, name: name.to_s.humanize, tournament:)
        end
      end

      let(:round1) { create(:round, tournament:, stage:, number: 1, completed: true) }
      let(:round2) { create(:round, tournament:, stage:, number: 2, completed: true) }
      let(:round3) { create(:round, tournament:, stage:, number: 3) }
      let(:pairer) { described_class.new(round3) }

      before do
        create(:pairing, round: round1,
                         player1: bob, player2: alice,
                         score1: 3, score2: 0,
                         side: :player1_is_corp)
        create(:pairing, round: round2,
                         player1: alice, player2: bob,
                         score1: 3, score2: 0,
                         side: :player1_is_corp)
      end

      it 'round 3 has no valid pairings to make' do
        pairer.pair!

        round3.reload
        expect(round3.pairings.count).to eq(0)
      end
    end

    context '4 players, final round of a 6 round event with a large points gap' do
      %i[ruben bea cal dee].each do |name|
        let!(name) do
          create(:player, name: name.to_s.humanize, tournament:)
        end
      end

      let(:rounds) do
        (1..5).map { |n| create(:round, tournament:, stage:, number: n, completed: true) }
      end
      let(:round6) { create(:round, tournament:, stage:, number: 6) }
      let(:pairer) { described_class.new(round6) }

      before do
        # Every pairing has been played twice except Ann vs Dee and Bea vs Cal, which have been played once.
        # Ruben has won every game (15 points) and Dee has won once (3 points).
        [
          [0, ruben, bea, 3, 0], [0, cal, dee, 0, 3],
          [1, cal, ruben, 0, 3], [1, bea, dee, 3, 0],
          [2, bea, ruben, 0, 3], [2, dee, cal, 0, 3],
          [3, ruben, cal, 3, 0], [3, dee, bea, 0, 3],
          [4, ruben, dee, 3, 0], [4, bea, cal, 3, 0]
        ].each do |index, corp, runner, corp_score, runner_score|
          create(:pairing, round: rounds[index],
                           player1: corp, player2: runner,
                           score1: corp_score, score2: runner_score,
                           side: :player1_is_corp)
        end
      end

      it 'pairs the only remaining valid matchups' do
        pairer.pair!

        round6.reload
        expect(round6.pairings.count).to eq(2)
        round6.pairings.each do |pairing|
          if pairing.players.include?(ruben)
            expect(pairing.players).to contain_exactly(ruben, dee)
            expect(pairing.side_for(dee)).to eq(:corp)
          else
            expect(pairing.players).to contain_exactly(bea, cal)
            expect(pairing.side_for(cal)).to eq(:corp)
          end
        end
      end
    end

    context '5 players, 3 with first round bye' do
      %i[bye_bye_birdie jack jill hansel gretel].each do |name|
        let!(name) do
          create(:player, name: name.to_s.humanize, tournament:)
        end
      end

      before do
        bye_bye_birdie.update first_round_bye: true
        hansel.update first_round_bye: true
        gretel.update first_round_bye: true
      end

      it 'returns 3 pairings and bye player has bye' do
        pairer.pair!

        round.reload
        expect(round.pairings.count).to eq(4)

        player_pairings = round.pairings.map { |p| [p.player1.name, p.player2.name].sort }
        expect(player_pairings).to contain_exactly(
          [jack.name, jill.name],
          [nil_player.name, bye_bye_birdie.name],
          [nil_player.name, hansel.name],
          [nil_player.name, gretel.name]
        )
      end
    end

    context '5 players, 1 with first round bye' do
      %i[bye_bye_birdie jack jill hansel gretel].each do |name|
        let!(name) do
          create(:player, name: name.to_s.humanize, tournament:)
        end
      end

      before do
        bye_bye_birdie.update first_round_bye: true
      end

      it 'returns 3 pairings and bye player has bye' do
        pairer.pair!

        round.reload
        expect(round.pairings.count).to eq(3)

        player_pairings = round.pairings.map { |p| [p.player1.name, p.player2.name] }
        player_pairings.each do |pairing|
          # Bye goes to Bye Bye Birdie
          expect(pairing).to include(bye_bye_birdie.name) if pairing.include? nil_player.name
        end
      end
    end

    context 'with four players' do
      %i[jack jill hansel gretel].each do |name|
        let!(name) do
          create(:player, name: name.to_s.humanize, tournament:)
        end
      end

      it 'returns pairings for all players' do
        pairer.pair!

        round.reload
        expect(round.pairings.count).to eq(2)
        expect(round.pairings.map(&:players).flatten).to contain_exactly(jack, jill, hansel, gretel)
      end

      it 'assigns sides' do
        pairer.pair!

        round.reload
        expect(round.pairings.map(&:side).compact.count).to eq(2)
      end

      context 'when in second round' do
        let(:round1) { create(:round, stage:, number: 1, completed: true) }
        let(:round2) { create(:round, stage:, number: 2) }
        let(:pairer) { described_class.new(round2) }

        before do
          create(:pairing, round: round1,
                           player1: jack, player2: jill,
                           score1: 3, score2: 0,
                           side: :player1_is_corp)
          create(:pairing, round: round1,
                           player1: hansel, player2: gretel,
                           score1: 3, score2: 0,
                           side: :player1_is_runner)
        end

        it 'pairs based on points' do
          pairer.pair!

          round2.reload
          round2.pairings.each do |pairing|
            expect(pairing.players).to contain_exactly(jack, hansel) if pairing.players.include? jack
            expect(pairing.players).to contain_exactly(jill, gretel) if pairing.players.include? jill
          end
        end

        it 'assigns sides' do
          pairer.pair!

          round2.reload
          round2.pairings.each do |pairing|
            expect(pairing.side_for(jack)).to eq(:runner) if pairing.players.include? jack
            expect(pairing.side_for(jill)).to eq(:corp) if pairing.players.include? jill
          end
        end

        it 'allows repeat matchups' do
          earlier_round = create(:round, stage:, completed: true)
          create(:pairing, round: earlier_round, player1: jack, player2: hansel)

          pairer.pair!

          round2.reload
          round2.pairings.each do |pairing|
            expect(pairing.players).to contain_exactly(jack, hansel) if pairing.players.include? jack
            expect(pairing.players).to contain_exactly(jill, gretel) if pairing.players.include? jill
          end
        end

        it 'avoids third matchups' do
          create_list(:round, 2, stage:, completed: true).each do |earlier_round|
            create(:pairing, round: earlier_round, player1: jack, player2: hansel)
          end

          pairer.pair!

          round2.reload
          round2.pairings.each do |pairing|
            expect(pairing.players).not_to include(hansel) if pairing.players.include? jack
          end
        end

        context 'when side bias is bad for repeat matchup' do
          before do
            earlier_rounds = create_list(:round, 2, stage:, completed: true)
            create(:pairing, round: earlier_rounds[0], player1: jack, side: :player1_is_corp)
            create(:pairing, round: earlier_rounds[0], player1: hansel, side: :player1_is_runner)
            create(:pairing, round: earlier_rounds[1], player1: jack, player2: hansel, side: :player1_is_runner)
          end

          it 'avoids repeat matchups' do
            pairer.pair!

            round2.reload
            round2.pairings.each do |pairing|
              expect(pairing.players).not_to include(hansel) if pairing.players.include? jack
            end
          end
        end
      end
    end

    context 'with three players' do
      %i[snap crackle pop].each do |name|
        let!(name) do
          create(:player, name: name.to_s.humanize, tournament:)
        end
      end

      it 'creates bye' do
        pairer.pair!

        round.reload
        expect(round.pairings.count).to eq(2)
        expect(round.pairings.map(&:players).flatten).to contain_exactly(snap, crackle, pop, nil_player)
        # Byes for Single-sided swiss are only worth 3 points.
        round.pairings.each do |pairing|
          if pairing.players.include? nil_player
            if pairing.player1_id.nil?
              expect(pairing.score2).to eq(3)
            else
              expect(pairing.score1).to eq(3)
            end
          end
        end
      end

      it 'assigns sides' do
        pairer.pair!

        round.reload
        expect(round.pairings.bye.first.side).to be_nil
        expect(round.pairings.non_bye.first.side).not_to be_nil
      end

      context 'when in second round' do
        let(:round1) { create(:round, tournament:, stage:, number: 1, completed: true) }
        let(:round2) { create(:round, tournament:, stage:, number: 2) }
        let(:pairer) { described_class.new(round2) }

        before do
          create(:pairing, round: round1,
                           player1: snap, player2: crackle,
                           score1: 3, score2: 0,
                           side: :player1_is_corp)
          create(:pairing, round: round1,
                           player1: pop, player2: nil,
                           score1: 3, score2: 0,
                           side: nil)
        end

        it 'pairs based on points' do
          pairer.pair!

          round2.reload
          expect(round2.pairings.count).to eq(2)
          round2.pairings.each do |pairing|
            expect(pairing.players).to contain_exactly(snap, pop) if pairing.players.include? snap
            expect(pairing.players).to contain_exactly(crackle, nil_player) if pairing.players.include? crackle
          end
        end

        it 'assigns sides' do
          pairer.pair!

          round2.reload
          round2.pairings.each do |pairing|
            expect(pairing.side_for(snap)).to eq(:runner) if pairing.players.include? snap
            expect(pairing.side_for(crackle)).to be_nil if pairing.players.include? crackle
          end
        end

        it 'allows repeat matchups' do
          create(:pairing, player1: snap, player2: pop)

          pairer.pair!

          round2.reload
          round2.pairings.each do |pairing|
            expect(pairing.players).to contain_exactly(snap, pop) if pairing.players.include? snap
            expect(pairing.players).to contain_exactly(crackle, nil_player) if pairing.players.include? crackle
          end
        end

        it 'avoids second bye when real pairing was a tie' do
          # Round 1:
          #   Snap (1) vs Crackle (1) - tie so neither player gets the bye only on points.
          #   Pop (bye)
          # Standings
          #   Pop     3 (bye)
          #   Snap    1
          #   Crackle 1
          # Round 2:
          #   Pop (3) vs Crackle|Snap
          #   Crackle|Snap: Bye

          round1.pairings.delete_all
          create(:pairing, round: round1, player1: snap, player2: crackle, score1: 1, score2: 1,
                           side: :player1_is_runner)
          create(:pairing, round: round1, player1: pop, player2: nil, score1: 3)

          pairer.pair!

          round2.pairings.each do |pairing|
            expect(pairing.players).not_to include(pop) if pairing.players.include? nil_player
          end
        end
      end

      context 'when in third round' do
        let(:round1) { create(:round, tournament:, stage:, number: 1, completed: true) }
        let(:round2) { create(:round, tournament:, stage:, number: 2) }
        let(:pairer) { described_class.new(round2) }

        before do
          create(:pairing, round: round1,
                           player1: snap, player2: crackle,
                           score1: 3, score2: 0,
                           side: :player1_is_corp)
          create(:pairing, round: round1,
                           player1: pop, player2: nil,
                           score1: 3, score2: 0,
                           side: nil)
        end

        it 'avoids third matchups' do
          # Round 1:
          # Snap (R) vs Crackle (C)
          # Pop (Bye)
          round1.pairings.delete_all
          create(:pairing, round: round1, player1: snap, player2: crackle, score1: 0, score2: 3,
                           side: :player1_is_runner)
          create(:pairing, round: round1, player1: pop, player2: nil, score1: 1)

          # Set up Round 2
          round2.completed = true
          round2.save
          create(:pairing, round: round2, player1: snap, player2: crackle, score1: 3, score2: 0,
                           side: :player1_is_corp)
          create(:pairing, round: round2, player1: pop, player2: nil, score1: 1)

          # Artificial Standings
          # Snap    3
          # Crackle 3
          # Pop     2

          round3 = create(:round, tournament:, stage:, number: 3)
          pairer = described_class.new(round3)
          pairer.pair!

          round3.reload
          round3.pairings.each do |pairing|
            expect(pairing.players).not_to include(snap) if pairing.players.include? crackle
          end
        end

        it 'avoids second bye in > 2nd round.' do
          # Round 1:
          #   Snap (3) vs Crackle (0)
          #   Pop (bye)
          # Standings
          #   Snap    3
          #   Pop     3 (bye)
          #   Crackle 0
          # Round 2:
          #   Snap (3) vs Pop (0)
          #   Crackle: Bye
          # Standings
          #   Snap (6)
          #   Pop (3)
          #   Crackle (3)
          # Round 3:
          #   Pop vs Crackle
          #   Snap (Bye)

          create(:pairing, round: round2, player1: snap, player2: pop, score1: 3, score2: 0, side: :player1_is_runner)
          create(:pairing, round: round2, player1: crackle, player2: nil, score1: 3)

          round2.completed = true
          round2.save

          round3 = create(:round, tournament:, stage:, number: 3)
          pairer = described_class.new(round3)
          pairer.pair!

          round3.pairings.each do |pairing|
            # Real pairing should be pop vs. crackle
            expect(pairing.players).to contain_exactly(crackle, pop) unless pairing.players.include? nil_player
            # Snap will have the bye
            expect(pairing.players).to include(snap) if pairing.players.include? nil_player
          end
        end
      end
    end

    context 'when using a seeded Random, with tied matchings in round 2' do
      let(:players) { create_list(:player, 8, tournament:) }
      let(:round1) { create(:round, tournament:, stage:, number: 1, completed: true) }
      let(:round2) { create(:round, tournament:, stage:, number: 2) }

      # Player 1 corps every round 1 game; the first two corps win and the last two runners win.
      # Each score bracket has two +1 and two -1 side biases, with several matchings tied for
      # the best weight and only the seeded shuffle and coin flips decide between them.
      before do
        players.each_slice(2).with_index do |(corp, runner), i|
          create(:pairing, round: round1, player1: corp, player2: runner,
                           score1: i < 2 ? 3 : 0, score2: i < 2 ? 0 : 3, side: :player1_is_corp)
        end
      end

      def pair_with_seed(seed)
        round2.pairings.destroy_all
        described_class.new(round2, Random.new(seed)).pair!
        round2.reload.pairings.map { |p| [p.player1_id, p.player2_id, p.side, p.table_number] }.sort
      end

      it 'produces identical pairings, sides and tables for the same seed' do
        first_run = pair_with_seed(419)
        10.times do
          expect(pair_with_seed(419)).to eq(first_run)
        end
      end

      it 'picks different tied matches for a different seed' do
        seed1_pairings = pair_with_seed(1)
        expect(pair_with_seed(2)).not_to eq(seed1_pairings)
      end
    end
  end
end
