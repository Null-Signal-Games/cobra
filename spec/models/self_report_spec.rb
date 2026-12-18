# frozen_string_literal: true

RSpec.describe SelfReport do
  let(:plural) { create(:player, name: 'plural') }
  let(:spiderbro) { create(:player, name: 'spiderbro') }

  def report_for(pairing, **scores)
    ancestor_ids = pairing.slice(:round_id, :stage_id, :tournament_id).symbolize_keys
    described_class.create!(pairing:, **ancestor_ids, report_player_id: plural.user_id, **scores)
  end

  def side_scores(report)
    report.reload.slice(:score1, :score2, :score1_corp, :score1_runner, :score2_corp, :score2_runner).symbolize_keys
  end

  describe 'custom scores' do
    context 'when player 1 is corp' do
      let(:pairing) { create(:pairing, :player1_corp, player1: plural, player2: spiderbro) }

      it 'assigns player 1 corp points and player 2 runner points' do
        report = report_for(pairing, score1: 3, score2: 1)

        expect(side_scores(report)).to eq(score1: 3, score2: 1, score1_corp: 3, score1_runner: 0,
                                          score2_corp: 0, score2_runner: 1)
      end
    end

    context 'when player 1 is runner' do
      let(:pairing) { create(:pairing, :player1_runner, player1: plural, player2: spiderbro) }

      it 'assigns player 1 runner points and player 2 corp points' do
        report = report_for(pairing, score1: 3, score2: 1)

        expect(side_scores(report)).to eq(score1: 3, score2: 1, score1_corp: 0, score1_runner: 3,
                                          score2_corp: 1, score2_runner: 0)
      end
    end

    context 'when the pairing has no sides (double-sided swiss)' do
      let(:pairing) { create(:pairing, player1: plural, player2: spiderbro) }

      it 'keeps the totals and leaves side points empty' do
        report = report_for(pairing, score1: 4, score2: 1)

        expect(side_scores(report)).to eq(score1: 4, score2: 1, score1_corp: nil, score1_runner: nil,
                                          score2_corp: nil, score2_runner: nil)
      end
    end
  end

  describe 'side score presets' do
    let(:pairing) { create(:pairing, player1: plural, player2: spiderbro) }

    it 'combines side points into the totals' do
      report = report_for(pairing, score1_corp: 3, score1_runner: 0, score2_corp: 0, score2_runner: 3)

      expect(side_scores(report)).to eq(score1: 3, score2: 3, score1_corp: 3, score1_runner: 0,
                                        score2_corp: 0, score2_runner: 3)
    end
  end
end
