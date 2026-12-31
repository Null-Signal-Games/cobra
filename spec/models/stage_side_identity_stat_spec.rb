# frozen_string_literal: true

RSpec.describe StageSideIdentityStat do
  let(:tournament) { create(:tournament) }
  let!(:swiss) { tournament.current_stage }
  let(:pd) { create(:id_pd) }
  let(:ob) { create(:id_ob) }
  let(:esa) { create(:id_esa) }

  def counts(stage, side)
    described_class.where(stage:, side:).to_h { |row| [row.identity, row.num_players] }
  end

  def add_player(name, corp: nil, runner: nil)
    create(:player, tournament:, name:, corp_identity: corp&.name, runner_identity: runner&.name)
  end

  it 'counts the players using each identity, per side' do
    add_player('plural', corp: pd, runner: esa)
    add_player('spiderbro', corp: pd, runner: esa)
    add_player('jo_z', corp: ob, runner: esa)

    expect(counts(swiss, 'corp')).to eq(pd.name => 2, ob.name => 1)
    expect(counts(swiss, 'runner')).to eq(esa.name => 3)
  end

  it 'includes the stage and identity details' do
    add_player('plural', corp: pd, runner: esa)

    expect(described_class.find_by(side: 'corp')).to have_attributes(
      id: "#{swiss.id}:corp:#{pd.id}", tournament:, stage: swiss, stage_number: 1, stage_format: 'swiss',
      identity_id: pd.id, identity: pd.name, faction: 'haas-bioroid', num_players: 1
    )
  end

  it 'counts each stage separately' do
    plural = add_player('plural', corp: pd, runner: esa)
    add_player('spiderbro', corp: ob, runner: esa)
    cut = create(:stage, tournament:, number: 2, format: :single_elim)
    create(:registration, player: plural, stage: cut)

    expect(counts(swiss, 'corp')).to eq(pd.name => 1, ob.name => 1)
    expect(counts(cut, 'corp')).to eq(pd.name => 1)
    expect(described_class.where(stage: cut).pluck(:stage_number, :stage_format).uniq).to eq([[2, 'single_elim']])
  end

  it 'counts players without an identity as unspecified' do
    add_player('plural')

    expect(described_class.where(stage: swiss)).to contain_exactly(
      have_attributes(id: "#{swiss.id}:corp:0", side: 'corp', identity_id: nil, identity: 'Unspecified',
                      faction: 'unspecified', num_players: 1),
      have_attributes(id: "#{swiss.id}:runner:0", side: 'runner', identity_id: nil, identity: 'Unspecified',
                      faction: 'unspecified', num_players: 1)
    )
  end

  it 'combines the printings of an identity' do
    original = create(:catalyst_original)
    reprint = create(:catalyst_reprint)
    # Players are linked to an identity by name when saved, so set the printing directly.
    add_player('plural').update_columns(runner_identity_ref_id: original.id) # rubocop:disable Rails/SkipsModelValidations
    add_player('spiderbro').update_columns(runner_identity_ref_id: reprint.id) # rubocop:disable Rails/SkipsModelValidations

    expect(described_class.where(stage: swiss, side: 'runner')).to contain_exactly(
      have_attributes(identity: original.name, identity_id: original.id, num_players: 2)
    )
  end

  it 'is read-only' do
    add_player('plural')

    expect { described_class.first.update!(num_players: 5) }.to raise_error(ActiveRecord::ReadOnlyRecord)
  end
end
