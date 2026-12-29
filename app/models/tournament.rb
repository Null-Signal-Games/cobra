# frozen_string_literal: true

class Tournament < ApplicationRecord # rubocop:disable Metrics/ClassLength,Style/Documentation
  has_many :players, -> { order(:id) }, dependent: :destroy # rubocop:disable Rails/InverseOf
  belongs_to :user
  has_many :stages, -> { order(:number) }, dependent: :destroy # rubocop:disable Rails/InverseOf
  has_many :rounds
  has_many :pairings
  belongs_to :format, optional: true
  belongs_to :deckbuilding_restriction, optional: true
  belongs_to :official_prize_kit, optional: true
  belongs_to :tournament_type, optional: true
  belongs_to :card_set, optional: true

  scope :public_tournaments, -> { where(private: false) }

  # IANA time zone identifiers, e.g. "America/Chicago".
  TIME_ZONES = TZInfo::Timezone.all_identifiers.sort.freeze

  # This is a list of attributes that will be replaced with nil if they are blank.
  NULL_ATTRS = %w[
    additional_prizes_description
    card_set_id
    deckbuilding_restriction_id
    description
    event_link
    format_id
    official_prize_kit_id
    organizer_contact
    registration_starts
    stream_url
    time_zone
    tournament_starts
    tournament_type_id
  ].freeze
  before_validation :generate_slug, on: :create, unless: :slug
  before_save :nil_if_blank

  # TODO(plural): Rename double_elim to elimination
  enum :stage, { swiss: 0, double_elim: 1 }

  enum :cut_deck_visibility, { cut_decks_private: 0, cut_decks_open: 1, cut_decks_public: 2 }

  enum :swiss_deck_visibility, { swiss_decks_private: 0, swiss_decks_open: 1, swiss_decks_public: 2 }

  enum :swiss_format, { double_sided: 0, single_sided: 1 }

  delegate :new_round!, to: :current_stage
  delegate :pair_new_round!, to: :current_stage

  validates :name, :slug, presence: true
  validates :slug, uniqueness: true # rubocop:disable Rails/UniqueValidationWithoutIndex
  validates :stream_url, http_url: true, allow_blank: true
  validates :event_link, http_url: true, allow_blank: true
  validates :time_zone, inclusion: { in: TIME_ZONES, message: 'is not a valid time zone' }, allow_blank: true

  before_create :default_date, unless: :date
  after_create :create_stage

  def cut_to!(format, number, random: nil)
    previous_stage = current_stage
    stages.create!(
      format:,
      number: previous_stage.number + 1
    ).tap do |stage|
      previous_stage.standings(random:).top(number).each_with_index do |player, i|
        stage.registrations.create!(
          tournament: self,
          player:,
          seed: i + 1
        )
      end
    end
  end

  def lock_player_registrations!
    players.active.update(registration_locked: true)
    update(all_players_unlocked: false, any_player_unlocked: false)
  end

  def unlock_player_registrations!
    players.active.update(registration_locked: false)
    update(all_players_unlocked: true, any_player_unlocked: true)
  end

  def close_registration!
    update(registration_closed: true)
    lock_player_registrations!
  end

  def open_registration!
    update(registration_closed: false)
  end

  def registration_open?
    self_registration? && !registration_closed?
  end

  def stage_decks_open?(stage)
    if stage.elimination?
      cut_decks_open?
    elsif stage.any_swiss?
      swiss_decks_open?
    else
      false
    end
  end

  def stage_decks_public?(stage)
    if stage.elimination?
      cut_decks_public?
    elsif stage.any_swiss?
      swiss_decks_public?
    else
      false
    end
  end

  # Simple helper used when an API or UI needs to check if ids should be exposed.
  # Before a round is paired, identities should not be visible to players to avoid
  # any angle-shooting and id choices based on the id choices of other players.
  def show_identities?
    stages.first&.rounds&.any?
  end

  def generate_slug
    self.slug = rand(Integer(36**4)).to_s(36).upcase
    generate_slug if Tournament.exists?(slug:)
  end

  def current_stage
    stages.last
  end

  def single_elim_stage
    stages.find_by format: :single_elim
  end

  def double_elim_stage
    stages.find_by format: :double_elim
  end

  def unlocked_players
    players.active.where('registration_locked IS NOT TRUE')
  end

  def locked_players
    players.active.where('registration_locked IS TRUE')
  end

  def swiss_decks_visibility_desc
    if swiss_decks_public?
      'public'
    elsif swiss_decks_open?
      'open'
    else
      'private'
    end
  end

  def cut_decks_visibility_desc
    if cut_decks_public?
      'public'
    elsif cut_decks_open?
      'open'
    else
      'private'
    end
  end

  def self.min_visibility_swiss_or_cut(swiss, cut)
    swiss_visibility = Tournament.swiss_deck_visibilities[swiss]
    cut_visibility = Tournament.cut_deck_visibilities[cut]
    if cut_visibility < swiss_visibility
      Tournament.swiss_deck_visibilities.invert[cut_visibility]
    else
      swiss
    end
  end

  def self.max_visibility_cut_or_swiss(cut, swiss)
    cut_visibility = Tournament.cut_deck_visibilities[cut]
    swiss_visibility = Tournament.swiss_deck_visibilities[swiss]
    if swiss_visibility > cut_visibility
      Tournament.cut_deck_visibilities.invert[swiss_visibility]
    else
      cut
    end
  end

  protected

  def nil_if_blank
    NULL_ATTRS.each { |attr| self[attr] = nil if self[attr].blank? }
  end

  private

  def default_date
    self.date = Date.current
  end

  def create_stage
    stages.create(
      number: 1,
      format: single_sided? ? :single_sided_swiss : :swiss
    )
  end
end
