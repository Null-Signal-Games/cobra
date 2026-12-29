# frozen_string_literal: true

RSpec.describe Tournament do
  let(:tournament) { create(:tournament, player_count: 4) }

  it 'automatically populates slug' do
    sample = create(:tournament, slug: nil)

    expect(sample).to be_valid
    expect(sample.slug).not_to be_nil
  end

  it 'does not overwrite slug' do
    expect do
      tournament.update(name: 'new name')
    end.not_to change(tournament, :slug)
  end

  it 'automatically populates date' do
    expect(tournament.date).to eq(Date.current)
  end

  it 'automatically creates stage' do
    expect do
      tournament
    end.to change(Stage, :count).by(1)

    stage = tournament.stages.last

    expect(stage.number).to eq(1)
    expect(stage.swiss?).to be(true)
  end

  context 'when tournament is created with alternative swiss format' do
    let(:tournament) { create(:tournament, swiss_format: :single_sided) }

    it 'automatically creates stage with correct format' do
      expect do
        tournament
      end.to change(Stage, :count).by(1)

      stage = tournament.stages.last

      expect(stage.number).to eq(1)
      expect(stage.single_sided_swiss?).to be(true)
    end
  end

  describe 'stream_url' do
    it 'has no stream_url by default' do
      expect(tournament.stream_url).to be_nil
    end

    it 'can have a stream_url set' do
      tournament.update(stream_url: 'https://twitch.tv')

      expect(tournament.stream_url).to eq('https://twitch.tv')
    end

    it 'rejects stream url without a scheme' do
      tournament.update(stream_url: 'mycoolstreamsite.co.uk')

      expect(tournament).not_to be_valid
      expect(tournament.errors[:stream_url]).to include('must be a full URL starting with http:// or https://')
    end

    it 'rejects stream url with scheme other than http or https' do
      tournament.update(stream_url: 'ftp://example.com')

      expect(tournament).not_to be_valid
      expect(tournament.errors[:stream_url]).to include('must be a full URL starting with http:// or https://')
    end

    it 'rejects stream url with scheme but no host' do
      tournament.update(stream_url: 'http:example.com')

      expect(tournament).not_to be_valid
      expect(tournament.errors[:stream_url]).to include('must be a full URL starting with http:// or https://')
    end

    it 'rejects stream url with invalid URL' do
      tournament.update(stream_url: ' asdflkjhasd f asdflkjhas df ')

      expect(tournament).not_to be_valid
      expect(tournament.errors[:stream_url]).to include('is not a valid URL')
    end
  end

  describe 'event_link' do
    it 'has no event_link by default' do
      expect(tournament.event_link).to be_nil
    end

    it 'can have an event_link set' do
      tournament.update(event_link: 'https://alwaysberunning.net/tournaments/4723/milwaukee-megacity-championship')

      expect(tournament.event_link).to eq('https://alwaysberunning.net/tournaments/4723/milwaukee-megacity-championship')
    end

    it 'rejects event_link without a scheme' do
      tournament.update(event_link: 'mycoolstreamsite.co.uk')

      expect(tournament).not_to be_valid
      expect(tournament.errors[:event_link]).to include('must be a full URL starting with http:// or https://')
    end

    it 'rejects event_link with scheme other than http or https' do
      tournament.update(event_link: 'ftp://example.com')

      expect(tournament).not_to be_valid
      expect(tournament.errors[:event_link]).to include('must be a full URL starting with http:// or https://')
    end

    it 'rejects event_link with scheme but no host' do
      tournament.update(event_link: 'http:example.com')

      expect(tournament).not_to be_valid
      expect(tournament.errors[:event_link]).to include('must be a full URL starting with http:// or https://')
    end

    it 'rejects event_link with invalid URL' do
      tournament.update(event_link: ' asdflkjhasd f asdflkjhas df ')

      expect(tournament).not_to be_valid
      expect(tournament.errors[:event_link]).to include('is not a valid URL')
    end
  end

  describe 'time_zone' do
    it 'accepts IANA identifiers' do
      tournament.time_zone = 'America/Chicago'

      expect(tournament).to be_valid
    end

    it 'allows a blank time zone' do
      tournament.time_zone = nil

      expect(tournament).to be_valid
    end

    it 'rejects Rails zone names' do
      tournament.time_zone = 'Central Time (US & Canada)'

      expect(tournament).not_to be_valid
      expect(tournament.errors[:time_zone]).to include('is not a valid time zone')
    end
  end

  describe '#cut_to!' do
    let(:tournament) { create(:tournament) }
    let(:swiss) { tournament.stages.first }
    let(:cut) do
      tournament.cut_to! :double_elim, 4
    end
    let(:alpha) { create(:player, tournament:, name: 'Alpha') }
    let(:bravo) { create(:player, tournament:, name: 'Bravo') }
    let(:charlie) { create(:player, tournament:, name: 'Charlie') }
    let(:delta) { create(:player, tournament:, name: 'Delta') }
    let(:echo) { create(:player, tournament:, name: 'Echo') }
    let(:foxtrot) { create(:player, tournament:, name: 'Foxtrot') }
    let(:round) { create(:round, stage: swiss, completed: true) }

    before do
      create(:pairing, round:, player1: alpha, player2: bravo, score1: 5, score2: 4)
      create(:pairing, round:, player1: charlie, player2: delta, score1: 3, score2: 2)
      create(:pairing, round:, player1: echo, player2: foxtrot, score1: 1, score2: 0)
    end

    it 'creates elim stage' do
      expect do
        cut
      end.to change(Stage, :count).by(1)

      new_stage = tournament.current_stage

      aggregate_failures do
        expect(new_stage.number).to eq(2)
        expect(new_stage.double_elim?).to be(true)
      end
    end

    it 'creates registrations' do
      aggregate_failures do
        expect(cut.seed(1)).to eq(alpha)
        expect(cut.seed(2)).to eq(bravo)
        expect(cut.seed(3)).to eq(charlie)
        expect(cut.seed(4)).to eq(delta)
      end
    end
  end

  describe '#current_stage' do
    let!(:new_stage) { create(:stage, tournament:, number: 2) }

    it 'returns last stage' do
      expect(tournament.current_stage).to eq(new_stage)
    end
  end
end
