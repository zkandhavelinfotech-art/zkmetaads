const onboarding = require('./saas-onboarding');

const JOURNEYS = {
  D2C_ECOMMERCE: {
    title: 'Product discovery to purchase',
    summary: 'Turn product interest into consented conversations, checkout activity and verified orders.',
    audiences: ['New product shoppers', 'Past site visitors and engaged shoppers'],
    stages: ['Meta campaign', 'Product landing page', 'WhatsApp or checkout', 'Cart follow-up', 'Verified order', 'Repeat purchase'],
    outcomes: ['Qualified product enquiries', 'Checkout starts', 'Verified orders', 'Recorded order revenue'],
  },
  EDTECH_COACHING: {
    title: 'Education lead to enrollment',
    summary: onboarding.getScenarioForIndustry('EDTECH_COACHING')?.summary,
    audiences: ['Freshers / Students', 'Experienced Professionals / Job Seekers'],
    stages: onboarding.getScenarioForIndustry('EDTECH_COACHING')?.funnel?.map(stage => stage.label) || [],
    outcomes: ['Qualified education leads', 'Webinar registrations', 'Counselling completed', 'Verified course enrollment'],
  },
  REAL_ESTATE: {
    title: 'Property enquiry to site visit',
    summary: 'Route project interest to a sales team and record qualified visits and bookings.',
    audiences: ['Home buyers', 'Investors and commercial buyers'],
    stages: ['Meta lead campaign', 'Project enquiry', 'Need and budget qualification', 'Sales assignment', 'Site visit', 'Verified booking'],
    outcomes: ['Qualified enquiries', 'Site visits completed', 'Verified bookings', 'Recorded booking value'],
  },
  TOURISM_TRAVEL: {
    title: 'Travel enquiry to completed booking',
    summary: 'Turn interest in a tour or experience into an itinerary discussion and verified booking.',
    audiences: ['Destination and experience explorers', 'Families and group planners'],
    stages: ['Meta campaign', 'Travel enquiry', 'Dates, group and preference qualification', 'Itinerary consultation', 'Booking confirmation', 'Trip completed'],
    outcomes: ['Qualified enquiries', 'Itineraries shared', 'Verified bookings', 'Completed trips and recorded revenue'],
  },
  HEALTHCARE_WELLNESS: {
    title: 'Wellness enquiry to appointment',
    summary: 'Capture appointment requests and route them to authorized clinic staff.',
    audiences: ['Local service seekers', 'Returning patients'],
    stages: ['Meta campaign', 'Consent-based enquiry', 'Service and location routing', 'Staff follow-up', 'Appointment attended'],
    outcomes: ['Qualified enquiries', 'Appointments booked', 'Appointments attended'],
  },
  HOMECARE_AGENCY: {
    title: 'Home care enquiry or caregiver application',
    summary: 'Keep family care requests separate from caregiver and nurse recruitment.',
    audiences: ['Families seeking care', 'Caregivers & Nurses'],
    stages: ['Meta campaign', 'WhatsApp intake and consent', 'Service or job-seeker routing', 'Care qualification or private verification', 'Coordinator handoff', 'Service outcome recorded'],
    outcomes: ['Care enquiries', 'Qualified caregiver applications', 'Coordinator handoffs', 'Confirmed service starts'],
  },
  B2B_SAAS_AGENCY: {
    title: 'B2B lead to qualified opportunity',
    summary: 'Route demo requests through qualification, sales follow-up and a recorded opportunity outcome.',
    audiences: ['Decision makers', 'Business operators and agency owners'],
    stages: ['Meta campaign', 'Demo request', 'Company and need qualification', 'Sales assignment', 'Demo completed', 'Opportunity outcome'],
    outcomes: ['Qualified opportunities', 'Demos completed', 'Verified won opportunities', 'Recorded contract value'],
  },
};

function normalizeIndustry(value) {
  const key = String(value || '').trim().toUpperCase();
  return JOURNEYS[key] ? key : 'D2C_ECOMMERCE';
}

function getJourney(tenant) {
  const industry = normalizeIndustry(tenant?.industry);
  const domain = onboarding.getIndustries().industries.find(item => item.id === industry);
  const journey = JOURNEYS[industry];
  return {
    tenantId: String(tenant?.id || ''),
    clientName: tenant?.name || '',
    industry,
    projectOverview: {
      title: domain?.name || industry,
      summary: journey.summary,
      audiences: journey.audiences,
      scope: journey.stages,
      measurableOutcomes: journey.outcomes,
    },
    journey: { title: journey.title, stages: journey.stages },
    campaignTemplates: (domain?.exampleCampaign ? [{
      name: domain.exampleCampaign,
      objectiveOptions: domain.suggestedObjectives,
      placements: domain.defaultPlacements,
      status: 'DRAFT_TEMPLATE',
      requiresClientReview: true,
    }] : []),
    results: { source: 'CRM_AND_PROVIDER_DATA_ONLY', liveData: false, message: 'No performance values are shown until this client has verified campaign and CRM outcome records.' },
  };
}

module.exports = { JOURNEYS, normalizeIndustry, getJourney };
