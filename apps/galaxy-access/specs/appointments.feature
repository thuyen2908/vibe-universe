Feature: Appointments

  Background:
    Given the merchant is signed in

  @web @android
  Scenario: Refuse an appointment on a past date
    When I open the appointment book
    Then the book shows today, with a column for "Any Technician"
    When I go to the day before
    Then the book shows yesterday
    When I try to book "Any Technician" at "10:00 AM"
    Then I see the message "Cannot make appointment prior to today"
