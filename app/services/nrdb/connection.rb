# frozen_string_literal: true

module Nrdb
  class Connection # rubocop:disable Style/Documentation
    class Error < StandardError; end

    def initialize(user = nil, access_token = nil)
      @user = user
      @access_token = access_token || user.try(:nrdb_access_token)
    end

    def player_info
      resp = connection.get('/api/2.0/private/account/info')
      raise Error, 'NRDB API connection failed' unless resp.success?

      JSON.parse(resp.body).with_indifferent_access[:data]
    end

    def decks
      resp = connection.get('/api/2.0/private/decks')
      raise Error, 'NRDB API connection failed' unless resp.success?

      JSON.parse(resp.body).with_indifferent_access[:data]
          .sort_by { |d| -(d[:date_update] || '').to_datetime.to_i }
    end

    # One of the user's decks, or nil if they have no deck with this UUID.
    def deck(uuid)
      resp = connection.get("/api/2.0/private/deck/#{uuid}")
      return nil if resp.status == 404
      raise Error, 'NRDB API connection failed' unless resp.success?

      JSON.parse(resp.body).with_indifferent_access[:data].first
    end

    def cards
      resp = public_connection.get('/api/2.0/public/cards')
      raise Error, 'NRDB API connection failed' unless resp.success?

      JSON.parse(resp.body).with_indifferent_access[:data]
    end

    private

    attr_reader :access_token

    def connection
      # TODO: allow the NRDB url to be configurable for local testing.
      @connection ||= Faraday.new(url: 'https://netrunnerdb.com') do |conn|
        conn.adapter :net_http
        conn.headers[:Authorization] = "Bearer #{access_token}"
      end
    end

    def public_connection
      @public_connection ||= Faraday.new(url: 'https://netrunnerdb.com') do |conn|
        conn.adapter :net_http
      end
    end
  end
end
