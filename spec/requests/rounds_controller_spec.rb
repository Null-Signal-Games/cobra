# frozen_string_literal: true

RSpec.describe RoundsController do
  describe 'pairings data' do
    let(:organiser) { create(:user) }
    let(:tournament) { create(:tournament, name: 'My Tournament', user: organiser) }
    let!(:alice) { create(:player, tournament:, name: 'Alice', pronouns: 'she/her') }

    before do
      create(:player, tournament:, name: 'Bob', pronouns: 'he/him')
      create(:player, tournament:, name: 'Charlie', pronouns: 'she/her')
    end

    describe 'during player meeting' do
      it 'displays without logging in' do
        sign_in nil
        get pairings_data_api_classic_tournament_rounds_path(tournament)

        expect(compare_body(response))
          .to eq(
            'policy' => { 'update' => false },
            'stages' => [swiss_stage_with_rounds([])],
            'warnings' => nil
          )
      end

      it 'displays as player' do
        sign_in alice
        get pairings_data_api_classic_tournament_rounds_path(tournament)

        expect(compare_body(response))
          .to eq(
            'policy' => { 'update' => false },
            'stages' => [swiss_stage_with_rounds([])],
            'warnings' => nil
          )
      end

      it 'displays as organiser' do
        sign_in organiser
        get pairings_data_api_classic_tournament_rounds_path(tournament)

        expect(compare_body(response))
          .to eq(
            'policy' => { 'update' => true },
            'stages' => [swiss_stage_with_rounds([])],
            'warnings' => [nil]
          )
      end
    end

    describe 'during first swiss round before any results' do
      before do
        Pairer.new(tournament.new_round!, Random.new(0)).pair!
      end

      it 'displays without logging in' do
        sign_in nil
        get pairings_data_api_classic_tournament_rounds_path(tournament)
        expect(compare_body(response))
          .to eq({
                   'policy' => { 'update' => false },
                   'stages' => [swiss_stage_with_rounds(
                     [
                       {
                         'number' => 1,
                         'completed' => false,
                         'pairings' => [
                           { 'intentional_draw' => false,
                             'player1' => player_with_no_ids('Charlie', 'she/her'),
                             'player2' => player_with_no_ids('Bob', 'he/him'),
                             'policy' => { 'self_report' => false },
                             'ui_metadata' => { 'row_highlighted' => false },
                             'reported' => false,
                             'score1' => nil,
                             'score1_corp' => nil,
                             'score1_runner' => nil,
                             'score2' => nil,
                             'score2_corp' => nil,
                             'score2_runner' => nil,
                             'two_for_one' => false,
                             'table_label' => 'Table 1', 'table_number' => 1, 'self_reports' => nil },
                           { 'intentional_draw' => false,
                             'player1' => player_with_no_ids('Alice', 'she/her'),
                             'player2' => bye_player,
                             'policy' => { 'self_report' => false },
                             'ui_metadata' => { 'row_highlighted' => false },
                             'reported' => true,
                             'score1' => 6,
                             'score1_corp' => nil,
                             'score1_runner' => nil,
                             'score2' => 0,
                             'score2_corp' => nil,
                             'score2_runner' => nil,
                             'two_for_one' => false,
                             'table_label' => 'Table 2', 'table_number' => 2, 'self_reports' => nil }
                         ],
                         'pairings_reported' => 1,
                         'length_minutes' => 65,
                         'timer' => { 'running' => false, 'paused' => false, 'started' => false }
                       }
                     ]
                   )],
                   'warnings' => nil
                 })
      end

      it 'displays as organiser' do
        sign_in organiser
        get pairings_data_api_classic_tournament_rounds_path(tournament)
        expect(compare_body(response))
          .to eq({
                   'policy' => { 'update' => true },
                   'stages' => [swiss_stage_with_rounds(
                     [
                       {
                         'number' => 1,
                         'completed' => false,
                         'pairings' => [
                           { 'intentional_draw' => false,
                             'player1' => player_with_no_ids('Charlie', 'she/her'),
                             'player2' => player_with_no_ids('Bob', 'he/him'),
                             'policy' => { 'self_report' => false }, # sees player view as a player
                             'ui_metadata' => { 'row_highlighted' => false },
                             'reported' => false,
                             'score1' => nil,
                             'score1_corp' => nil,
                             'score1_runner' => nil,
                             'score2' => nil,
                             'score2_corp' => nil,
                             'score2_runner' => nil,
                             'two_for_one' => false,
                             'table_label' => 'Table 1', 'table_number' => 1, 'self_reports' => nil },
                           { 'intentional_draw' => false,
                             'player1' => player_with_no_ids('Alice', 'she/her'),
                             'player2' => bye_player,
                             'policy' => { 'self_report' => false }, # sees player view as a player
                             'ui_metadata' => { 'row_highlighted' => false },
                             'reported' => true,
                             'score1' => 6,
                             'score1_corp' => nil,
                             'score1_runner' => nil,
                             'score2' => 0,
                             'score2_corp' => nil,
                             'score2_runner' => nil,
                             'two_for_one' => false,
                             'table_label' => 'Table 2', 'table_number' => 2, 'self_reports' => nil }
                         ],
                         'pairings_reported' => 1,
                         'length_minutes' => 65,
                         'timer' => { 'running' => false, 'paused' => false, 'started' => false }
                       }
                     ]
                   )],
                   'warnings' => [nil]
                 })
      end
    end

    describe 'during cut before any results' do
      before do
        Pairer.new(tournament.new_round!, Random.new(0)).pair!
        # All three players are tied (round 1 is incomplete), so seed the tiebreak shuffle.
        tournament.cut_to!(:single_elim, 3, random: Random.new(0))
        Pairer.new(tournament.new_round!, Random.new(0)).pair!
      end

      it 'displays without logging in' do
        sign_in nil
        get pairings_data_api_classic_tournament_rounds_path(tournament)
        expect(compare_body(response))
          .to eq({
                   'policy' => { 'update' => false },
                   'stages' => [
                     swiss_stage_with_rounds(
                       [
                         {
                           'number' => 1,
                           'completed' => false,
                           'pairings' => [
                             { 'intentional_draw' => false,
                               'player1' => player_with_no_ids('Charlie', 'she/her'),
                               'player2' => player_with_no_ids('Bob', 'he/him'),
                               'policy' => { 'self_report' => false },
                               'ui_metadata' => { 'row_highlighted' => false },
                               'reported' => false,
                               'score1' => nil,
                               'score1_corp' => nil,
                               'score1_runner' => nil,
                               'score2' => nil,
                               'score2_corp' => nil,
                               'score2_runner' => nil,
                               'two_for_one' => false,
                               'table_label' => 'Table 1', 'table_number' => 1, 'self_reports' => nil },
                             { 'intentional_draw' => false,
                               'player1' => player_with_no_ids('Alice', 'she/her'),
                               'player2' => bye_player,
                               'policy' => { 'self_report' => false },
                               'ui_metadata' => { 'row_highlighted' => false },
                               'reported' => true,
                               'score1' => 6,
                               'score1_corp' => nil,
                               'score1_runner' => nil,
                               'score2' => 0,
                               'score2_corp' => nil,
                               'score2_runner' => nil,
                               'two_for_one' => false,
                               'table_label' => 'Table 2', 'table_number' => 2, 'self_reports' => nil }
                           ],
                           'pairings_reported' => 1,
                           'length_minutes' => 65,
                           'timer' => { 'running' => false, 'paused' => false, 'started' => false }
                         }
                       ]
                     ),
                     cut_stage_with_rounds(
                       [
                         {
                           'number' => 1,
                           'completed' => false,
                           'pairings' => [
                             { 'intentional_draw' => false,
                               'player1' => player_with_no_ids('Bob', 'he/him', seed: 2),
                               'player2' => player_with_no_ids('Alice', 'she/her', seed: 3),
                               'policy' => { 'self_report' => false },
                               'ui_metadata' => { 'row_highlighted' => false },
                               'reported' => false,
                               'score1' => nil,
                               'score1_corp' => nil,
                               'score1_runner' => nil,
                               'score2' => nil,
                               'score2_corp' => nil,
                               'score2_runner' => nil,
                               'two_for_one' => false,
                               'table_label' => 'Game 1', 'table_number' => 1, 'self_reports' => nil }
                           ],
                           'pairings_reported' => 0,
                           'length_minutes' => 40,
                           'timer' => { 'running' => false, 'paused' => false, 'started' => false }
                         }
                       ]
                     )
                   ],
                   'warnings' => nil
                 })
      end

      it 'displays bracket info' do
        sign_in nil
        get brackets_api_classic_tournament_rounds_path(tournament)
        expect(compare_body(response))
          .to eq({
                   'stages' => [
                     swiss_stage_with_rounds(
                       [
                         {
                           'number' => 1,
                           'completed' => false,
                           'pairings' => [
                             { 'intentional_draw' => false,
                               'player1' => player_with_no_ids('Charlie', 'she/her'),
                               'player2' => player_with_no_ids('Bob', 'he/him'),
                               'policy' => { 'self_report' => false },
                               'ui_metadata' => { 'row_highlighted' => false },
                               'reported' => false,
                               'score1' => nil,
                               'score1_corp' => nil,
                               'score1_runner' => nil,
                               'score2' => nil,
                               'score2_corp' => nil,
                               'score2_runner' => nil,
                               'two_for_one' => false,
                               'table_label' => 'Table 1', 'table_number' => 1, 'self_reports' => nil },
                             { 'intentional_draw' => false,
                               'player1' => player_with_no_ids('Alice', 'she/her'),
                               'player2' => bye_player,
                               'policy' => { 'self_report' => false },
                               'ui_metadata' => { 'row_highlighted' => false },
                               'reported' => true,
                               'score1' => 6,
                               'score1_corp' => nil,
                               'score1_runner' => nil,
                               'score2' => 0,
                               'score2_corp' => nil,
                               'score2_runner' => nil,
                               'two_for_one' => false,
                               'table_label' => 'Table 2', 'table_number' => 2, 'self_reports' => nil }
                           ],
                           'pairings_reported' => 1,
                           'length_minutes' => 65,
                           'timer' => { 'running' => false, 'paused' => false, 'started' => false }
                         }
                       ]
                     ),
                     cut_stage_with_rounds(
                       [
                         {
                           'number' => 1,
                           'completed' => false,
                           'pairings' => [
                             { 'intentional_draw' => false,
                               'player1' => player_with_no_ids('Bob', 'he/him', seed: 2),
                               'player2' => player_with_no_ids('Alice', 'she/her', seed: 3),
                               'policy' => { 'self_report' => false },
                               'ui_metadata' => { 'row_highlighted' => false },
                               'reported' => false,
                               'score1' => nil,
                               'score1_corp' => nil,
                               'score1_runner' => nil,
                               'score2' => nil,
                               'score2_corp' => nil,
                               'score2_runner' => nil,
                               'two_for_one' => false,
                               'table_label' => 'Game 1', 'table_number' => 1, 'self_reports' => nil,
                               'round' => 1, 'bracket_type' => 'upper', 'winner_game' => 2, 'loser_game' => nil,
                               'player1_seed' => 2, 'player2_seed' => 3 }
                           ],
                           'pairings_reported' => 0,
                           'length_minutes' => 40,
                           'timer' => { 'running' => false, 'paused' => false, 'started' => false }
                         },
                         {
                           'number' => 2,
                           'pairings' => [
                             {
                               'table_number' => 2,
                               'round' => 2,
                               'bracket_type' => 'upper',
                               'winner_game' => nil,
                               'loser_game' => nil,
                               'player1_seed' => 1,
                               'player2_seed' => nil
                             }
                           ]
                         }
                       ]
                     )
                   ]
                 })
      end
    end

    describe 'during single sided swiss after first round results' do
      before do
        tournament.update(swiss_format: :single_sided)
        Pairer.new(tournament.new_round!, Random.new(0)).pair!
        pairings = tournament.stages.last.rounds.last.pairings
        pairings.first.update(side: :player1_is_corp,
                              score1: 3, score1_corp: 3, score1_runner: 0,
                              score2: 0, score2_corp: 0, score2_runner: 0)
      end

      it 'displays without logging in' do
        sign_in nil
        get pairings_data_api_classic_tournament_rounds_path(tournament)
        expect(compare_body(response))
          .to eq({
                   'policy' => { 'update' => false },
                   'stages' => [swiss_stage_with_rounds(
                     [
                       {
                         'number' => 1,
                         'completed' => false,
                         'pairings' => [
                           { 'intentional_draw' => false,
                             'player1' => player_with_no_ids('Charlie', 'she/her', side: 'corp', side_label: '(Corp)'),
                             'player2' => player_with_no_ids('Bob', 'he/him', side: 'runner', side_label: '(Runner)'),
                             'policy' => { 'self_report' => false },
                             'ui_metadata' => { 'row_highlighted' => false },
                             'reported' => true,
                             'score1' => 3,
                             'score1_corp' => 3,
                             'score1_runner' => 0,
                             'score2' => 0,
                             'score2_corp' => 0,
                             'score2_runner' => 0,
                             'two_for_one' => false,
                             'table_label' => 'Table 1', 'table_number' => 1, 'self_reports' => nil },
                           { 'intentional_draw' => false,
                             'player1' => player_with_no_ids('Alice', 'she/her'),
                             'player2' => bye_player,
                             'policy' => { 'self_report' => false },
                             'ui_metadata' => { 'row_highlighted' => false },
                             'reported' => true,
                             'score1' => 6,
                             'score1_corp' => nil,
                             'score1_runner' => nil,
                             'score2' => 0,
                             'score2_corp' => nil,
                             'score2_runner' => nil,
                             'two_for_one' => false,
                             'table_label' => 'Table 2', 'table_number' => 2, 'self_reports' => nil }
                         ],
                         'pairings_reported' => 2,
                         'length_minutes' => 65,
                         'timer' => { 'running' => false, 'paused' => false, 'started' => false }
                       }
                     ]
                   )],
                   'warnings' => nil
                 })
      end
    end

    describe 'during single sided swiss after first round results - player1 is runner' do
      before do
        tournament.update(swiss_format: :single_sided)
        Pairer.new(tournament.new_round!, Random.new(0)).pair!
        pairings = tournament.stages.last.rounds.last.pairings
        pairings.first.update(side: :player1_is_runner,
                              score1: 3, score1_corp: 0, score1_runner: 3,
                              score2: 0, score2_corp: 0, score2_runner: 0)
      end

      it 'displays player 1 score on the right (runner) side' do
        sign_in nil
        get pairings_data_api_classic_tournament_rounds_path(tournament)
        expect(compare_body(response))
          .to eq({
                   'policy' => { 'update' => false },
                   'stages' => [swiss_stage_with_rounds(
                     [
                       {
                         'number' => 1,
                         'completed' => false,
                         'pairings' => [
                           { 'intentional_draw' => false,
                             'player1' => player_with_no_ids(
                               'Charlie', 'she/her', side: 'runner', side_label: '(Runner)'
                             ),
                             'player2' => player_with_no_ids('Bob', 'he/him', side: 'corp', side_label: '(Corp)'),
                             'policy' => { 'self_report' => false },
                             'ui_metadata' => { 'row_highlighted' => false },
                             'reported' => true,
                             'score1' => 3,
                             'score1_corp' => 0,
                             'score1_runner' => 3,
                             'score2' => 0,
                             'score2_corp' => 0,
                             'score2_runner' => 0,
                             'two_for_one' => false,
                             'table_label' => 'Table 1', 'table_number' => 1, 'self_reports' => nil },
                           { 'intentional_draw' => false,
                             'player1' => player_with_no_ids('Alice', 'she/her'),
                             'player2' => bye_player,
                             'policy' => { 'self_report' => false },
                             'ui_metadata' => { 'row_highlighted' => false },
                             'reported' => true,
                             'score1' => 6,
                             'score1_corp' => nil,
                             'score1_runner' => nil,
                             'score2' => 0,
                             'score2_corp' => nil,
                             'score2_runner' => nil,
                             'two_for_one' => false,
                             'table_label' => 'Table 2', 'table_number' => 2, 'self_reports' => nil }
                         ],
                         'pairings_reported' => 2,
                         'length_minutes' => 65,
                         'timer' => { 'running' => false, 'paused' => false, 'started' => false }
                       }
                     ]
                   )],
                   'warnings' => nil
                 })
      end
    end
  end

  def compare_body(response)
    body = JSON.parse(response.body)
    body['tournament']&.delete 'date'
    body['tournament']&.delete 'created_at'
    body['tournament']&.delete 'updated_at'
    body['stages'].each do |stage|
      stage.delete 'id'
      stage['rounds'].each do |round|
        round.delete 'id'
        round['pairings'].each do |pairing|
          pairing.delete 'id'
          pairing['player1']&.delete 'id'
          pairing['player2']&.delete 'id'
        end
      end
    end
    body
  end

  def player_with_no_ids(name, pronouns, side: nil, side_label: nil, seed: nil)
    {
      'name' => name,
      'pronouns' => pronouns,
      'user_id' => nil,
      'corp_id' => { 'faction' => nil, 'name' => nil },
      'runner_id' => { 'faction' => nil, 'name' => nil },
      'seed' => seed,
      'side' => side,
      'side_label' => side_label
    }
  end

  def bye_player
    {
      'name' => nil,
      'pronouns' => nil,
      'user_id' => nil,
      'corp_id' => nil,
      'runner_id' => nil,
      'seed' => nil,
      'side' => nil,
      'side_label' => nil
    }
  end

  def swiss_stage_with_rounds(rounds)
    {
      'name' => 'Swiss',
      'format' => 'swiss',
      'is_single_sided' => false,
      'is_elimination' => false,
      'rounds' => rounds,
      'view_decks' => false,
      'player_count' => 3
    }
  end

  def cut_stage_with_rounds(rounds)
    {
      'name' => 'Single Elim',
      'format' => 'single_elim',
      'is_single_sided' => true,
      'is_elimination' => true,
      'rounds' => rounds,
      'view_decks' => false,
      'player_count' => 3
    }
  end
end
