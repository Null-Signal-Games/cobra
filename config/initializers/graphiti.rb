# frozen_string_literal: true

Graphiti.cache = Rails.cache

Graphiti.configure do |config|
  config.cache_rendering = true
  config.pagination_links = true
end

# Patch Graphiti::Delegates::Pagination to resolve route placeholders
# (e.g. :tournament_id) in top-level self and pagination links.
module Graphiti
  module Delegates
    class Pagination # rubocop:disable Style/Documentation
      alias orig_pagination_link pagination_link

      def pagination_link(page)
        link_str = orig_pagination_link(page)
        return link_str unless link_str

        params_hash = pagination_params.with_indifferent_access
        filter_params = (params_hash[:filter] || {}).with_indifferent_access

        link_str.gsub(/:([a-zA-Z_]+)/) do |match|
          param_name = Regexp.last_match(1)
          params_hash[param_name] || filter_params[param_name] || match
        end
      end
    end
  end
end

# Do a bit of magic to stop false-positive Bullet alerts from Graphiti.
# Notify Bullet so reading sideloaded associations when serializing is not flagged as N+1.
if defined?(Bullet)
  Graphiti::Adapters::ActiveRecord.prepend(Module.new do
    def associate_all(parent, children, association_name, association_type)
      if activerecord_associate?(parent, children[0], association_name)
        Bullet::Detector::Association.add_object_associations(parent, association_name.to_sym)
      end
      super
    end

    def associate(parent, child, association_name, association_type)
      if activerecord_associate?(parent, child, association_name)
        Bullet::Detector::Association.add_object_associations(parent, association_name.to_sym)
      end
      super
    end
  end)
end
