# frozen_string_literal: true

# ApplicationResource is similar to ApplicationRecord - a base class that
# holds configuration/methods for subclasses.
# All Resources should inherit from ApplicationResource.
class ApplicationResource < Graphiti::Resource
  # Use the ActiveRecord Adapter for all subclasses.
  # Subclasses can still override this default.
  self.abstract_class = true
  self.adapter = Graphiti::Adapters::ActiveRecord
  self.base_url = Rails.application.routes.default_url_options[:host]

  # Default to the public endpoint namespace.
  self.endpoint_namespace = '/api/v1/public'
  self.autolink = true
  link(:self) { |resource| "#{endpoint[:url]}/#{resource.id}" } if endpoint[:actions].include?(:show)

  # The signed-in user making the request, or nil for a signed out user.
  def viewer
    context.respond_to?(:current_user) ? context.current_user : nil
  end

  # TODO(plural): Move this to Tournament#staff? check when we add it.
  def tournament_organizer?(tournament)
    viewer.present? && tournament&.user_id == viewer.id
  end
end
