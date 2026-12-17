# frozen_string_literal: true

RSpec.describe DemoTournament do
  describe '.create' do
    it 'registers every player with the stage and tournament ids' do
      demo = described_class.create(tournament_name: 'Demo', format: 'double_sided', num_players: 4,
                                    owner: create(:user))

      expect(demo.current_stage.registrations.reload)
        .to have_attributes(size: 4).and all(have_attributes(tournament_id: demo.id))
    end
  end
end
