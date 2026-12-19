/**
 * Enterprise Analytics, Automated Retargeting & White-Label Reporting Engine (v1.6.0 GA)
 * Strictly deterministic, rule-based, and mathematical (ZERO AI).
 */

class EnterpriseAnalyticsEngine {
  constructor() {
    // In-memory retargeting workflows per tenant
    this.retargetingWorkflows = {
      smeram: [
        {
          id: 'rtg-smeram-01',
          name: 'Instant Form Drop-Off Remarketing',
          trigger: 'FORM_DROP_OFF',
          lookbackDays: 14,
          adCreative: 'Hair Oil 10% First Order Promo (9:16 Reel)',
          budgetAllocationINR: 250,
          status: 'ACTIVE',
          audienceSize: 1420,
          exclusions: ['PURCHASED_CUSTOMERS', 'WON_LEADS']
        },
        {
          id: 'rtg-smeram-02',
          name: 'Video 50%+ Engagers Retargeting',
          trigger: 'VIDEO_50_PCT',
          lookbackDays: 30,
          adCreative: 'Ayurgold Facepack Social Proof Testimonials',
          budgetAllocationINR: 300,
          status: 'ACTIVE',
          audienceSize: 3890,
          exclusions: ['PURCHASED_CUSTOMERS']
        },
        {
          id: 'rtg-smeram-03',
          name: 'Website Cart Abandoners',
          trigger: 'WEBSITE_NON_BUYERS',
          lookbackDays: 7,
          adCreative: 'Virali Thailam Pain Relief Quick Dispatch',
          budgetAllocationINR: 200,
          status: 'ACTIVE',
          audienceSize: 980,
          exclusions: ['PURCHASED_CUSTOMERS']
        }
      ],
      rta: [
        {
          id: 'rtg-rta-01',
          name: 'Webinar Drop-Off Re-engagement',
          trigger: 'WEBINAR_MISSED',
          lookbackDays: 7,
          adCreative: 'Next Masterclass VIP Seat Invitation',
          budgetAllocationINR: 400,
          status: 'ACTIVE',
          audienceSize: 1120,
          exclusions: ['ENROLLED_STUDENTS']
        }
      ]
    };

    // White-label branding configurations per tenant
    this.whiteLabelConfigs = {
      smeram: {
        tenantId: 'smeram',
        brandName: 'Smeram Naturals Direct Growth Portal',
        agencyName: 'ZK Media & Performance Suite',
        logoUrl: '/images/smeram-logo.png',
        primaryColor: '#059669', // emerald
        accentColor: '#10b981',
        customDomain: 'ads.smeram-naturals.in',
        supportEmail: 'care@smeram-naturals.in',
        reportHeader: 'CONFIDENTIAL: Smeram Naturals Meta Performance Audit',
        currency: 'INR'
      },
      rta: {
        tenantId: 'rta',
        brandName: 'Recruitment Training Academy Analytics',
        agencyName: 'ZK EdTech Media Suite',
        logoUrl: '/images/rta-logo.png',
        primaryColor: '#2563eb', // royal blue
        accentColor: '#3b82f6',
        customDomain: 'admetrics.rta-academy.in',
        supportEmail: 'admissions@rta-academy.in',
        reportHeader: 'CONFIDENTIAL: RTA Candidate Acquisition Dashboard',
        currency: 'INR'
      }
    };
  }

  /**
   * Generates Executive Analytics with strict distinction between CPL and CPQL.
   */
  getExecutiveSummary(tenantId = 'smeram', dateRange = '30d') {
    const isSmeram = tenantId.toLowerCase() === 'smeram';

    if (isSmeram) {
      // Deterministic performance metrics for Smeram D2C Catalog campaigns
      const campaigns = [
        {
          id: 'cmp-smeram-hair-oil',
          name: 'Smeram Hair Oil - Conversions & Orders',
          status: 'ACTIVE',
          objective: 'OUTCOME_SALES',
          amountSpent: 18500,
          impressions: 124500,
          reach: 89200,
          linkClicks: 3720,
          leads: 186,          // Total raw enquiries / checkouts
          qualifiedLeads: 142, // Completed orders / verified intent
          revenue: 64500,
          adSets: [
            { name: 'Broad Kerala & Tamil Nadu - 9:16 Video', spend: 11500, leads: 118, qualifiedLeads: 94, revenue: 42500 },
            { name: 'Lookalike 2% Past Purchasers', spend: 7000, leads: 68, qualifiedLeads: 48, revenue: 22000 }
          ]
        },
        {
          id: 'cmp-smeram-facepack',
          name: 'Ayurgold Facepack - Direct Sales',
          status: 'ACTIVE',
          objective: 'OUTCOME_SALES',
          amountSpent: 9800,
          impressions: 71200,
          reach: 52400,
          linkClicks: 2140,
          leads: 94,
          qualifiedLeads: 68,
          revenue: 33800,
          adSets: [
            { name: 'Beauty & Skincare Interests 22-45', spend: 6000, leads: 56, qualifiedLeads: 42, revenue: 20800 },
            { name: 'Advantage+ Audience Expansion', spend: 3800, leads: 38, qualifiedLeads: 26, revenue: 13000 }
          ]
        },
        {
          id: 'cmp-smeram-virali',
          name: 'Virali Thailam - Pain Relief Direct',
          status: 'ACTIVE',
          objective: 'OUTCOME_SALES',
          amountSpent: 6200,
          impressions: 44100,
          reach: 31800,
          linkClicks: 1180,
          leads: 52,
          qualifiedLeads: 34,
          revenue: 19400,
          adSets: [
            { name: 'Senior Wellness & Ayurveda 40+', spend: 6200, leads: 52, qualifiedLeads: 34, revenue: 19400 }
          ]
        }
      ];

      return this._computeAggregates(tenantId, 'Smeram Naturals D2C', campaigns);
    } else {
      // Deterministic omnichannel metrics for RTA
      const campaigns = [
        {
          id: 'cmp-rta-placement-leads',
          name: 'RTA HR Placement Masterclass Enquiries',
          status: 'ACTIVE',
          objective: 'OUTCOME_LEADS',
          amountSpent: 24000,
          impressions: 165000,
          reach: 110000,
          linkClicks: 4950,
          leads: 330,          // Total raw form submits
          qualifiedLeads: 185, // Hot & Warm leads (score >= 60)
          revenue: 112000,
          adSets: [
            { name: 'Job Seekers & Graduates Metro Cities', spend: 15000, leads: 210, qualifiedLeads: 120, revenue: 72000 },
            { name: 'EdTech Lookalike 1%', spend: 9000, leads: 120, qualifiedLeads: 65, revenue: 40000 }
          ]
        }
      ];

      return this._computeAggregates(tenantId, 'Recruitment Training Academy', campaigns);
    }
  }

  /**
   * Internal helper: computes mathematical KPIs with strict CPL vs CPQL clarity.
   */
  _computeAggregates(tenantId, brandLabel, campaigns) {
    let totalSpend = 0;
    let totalImpressions = 0;
    let totalReach = 0;
    let totalClicks = 0;
    let totalLeads = 0;
    let totalQualifiedLeads = 0;
    let totalRevenue = 0;

    const campaignSummaries = campaigns.map(c => {
      totalSpend += c.amountSpent;
      totalImpressions += c.impressions;
      totalReach += c.reach;
      totalClicks += c.linkClicks;
      totalLeads += c.leads;
      totalQualifiedLeads += c.qualifiedLeads;
      totalRevenue += c.revenue;

      const ctr = parseFloat(((c.linkClicks / c.impressions) * 100).toFixed(2));
      const cpc = parseFloat((c.amountSpent / c.linkClicks).toFixed(2));
      const cpm = parseFloat(((c.amountSpent / c.impressions) * 1000).toFixed(2));
      const frequency = parseFloat((c.impressions / c.reach).toFixed(2));
      const cpl = parseFloat((c.amountSpent / c.leads).toFixed(2));
      const cpql = parseFloat((c.amountSpent / c.qualifiedLeads).toFixed(2));
      const leadQualificationRate = parseFloat(((c.qualifiedLeads / c.leads) * 100).toFixed(1));
      const roas = parseFloat((c.revenue / c.amountSpent).toFixed(2));

      return {
        id: c.id,
        name: c.name,
        status: c.status,
        objective: c.objective,
        amountSpentINR: c.amountSpent,
        impressions: c.impressions,
        reach: c.reach,
        frequency,
        linkClicks: c.linkClicks,
        ctrPercent: ctr,
        cpcINR: cpc,
        cpmINR: cpm,
        totalLeads: c.leads,
        cplINR: cpl,
        qualifiedLeads: c.qualifiedLeads,
        cpqlINR: cpql,
        leadQualificationRatePercent: leadQualificationRate,
        revenueINR: c.revenue,
        roas,
        adSetsCount: c.adSets.length
      };
    });

    const globalCtr = parseFloat(((totalClicks / totalImpressions) * 100).toFixed(2));
    const globalCpc = parseFloat((totalSpend / totalClicks).toFixed(2));
    const globalCpm = parseFloat(((totalSpend / totalImpressions) * 1000).toFixed(2));
    const globalFrequency = parseFloat((totalImpressions / totalReach).toFixed(2));
    const globalCpl = parseFloat((totalSpend / totalLeads).toFixed(2));
    const globalCpql = parseFloat((totalSpend / totalQualifiedLeads).toFixed(2));
    const globalQualRate = parseFloat(((totalQualifiedLeads / totalLeads) * 100).toFixed(1));
    const globalRoas = parseFloat((totalRevenue / totalSpend).toFixed(2));

    // Budget consumption alerts & health evaluations
    const alerts = [];
    if (globalFrequency > 3.0) {
      alerts.push({
        level: 'WARNING',
        type: 'CREATIVE_FATIGUE',
        message: `High ad frequency (${globalFrequency}x). Retargeting or audience saturation detected. Refresh creatives.`
      });
    }
    if (globalQualRate < 40) {
      alerts.push({
        level: 'CRITICAL',
        type: 'LOW_QUALIFICATION',
        message: `Qualification rate is below 40% (${globalQualRate}%). CPQL is ₹${globalCpql}. Tighten form questions or targeting.`
      });
    } else {
      alerts.push({
        level: 'OPTIMAL',
        type: 'HEALTHY_CONVERSION',
        message: `Strong qualification rate of ${globalQualRate}%. Generating qualified leads at efficient CPQL of ₹${globalCpql}.`
      });
    }

    return {
      success: true,
      dataMode: 'DEMO',
      source: 'SYNTHETIC_SAMPLE_DATA',
      liveMetaData: false,
      tenantId,
      brandLabel,
      kpis: {
        amountSpentINR: totalSpend,
        impressions: totalImpressions,
        reach: totalReach,
        frequency: globalFrequency,
        linkClicks: totalClicks,
        ctrPercent: globalCtr,
        cpcINR: globalCpc,
        cpmINR: globalCpm,
        totalLeads,
        cplINR: globalCpl,             // Raw Cost Per Lead
        qualifiedLeads: totalQualifiedLeads,
        cpqlINR: globalCpql,           // PRIMARY KPI: Cost Per Qualified Lead
        leadQualificationRatePercent: globalQualRate,
        revenueINR: totalRevenue,
        roas: globalRoas               // Return on Ad Spend
      },
      keyDifferentiator: {
        metric: 'CPQL (Cost Per Qualified Lead)',
        description: 'Measures true customer acquisition efficiency rather than raw unverified volume.',
        cplVsCpqlRatio: parseFloat((globalCpql / globalCpl).toFixed(2)),
        wasteAvoidanceSavingsINR: Math.round(totalSpend * (1 - (totalQualifiedLeads / totalLeads)))
      },
      campaigns: campaignSummaries,
      alerts,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Compares two or more campaigns side-by-side with metric deltas.
   */
  compareCampaigns(tenantId = 'smeram', campaignIds = []) {
    const summary = this.getExecutiveSummary(tenantId);
    let targetCampaigns = summary.campaigns;

    if (campaignIds.length > 0) {
      targetCampaigns = targetCampaigns.filter(c => campaignIds.includes(c.id));
    }

    if (targetCampaigns.length < 2) {
      targetCampaigns = summary.campaigns.slice(0, 2);
    }

    const c1 = targetCampaigns[0];
    const c2 = targetCampaigns[1];

    const deltas = {
      cpqlDeltaINR: parseFloat((c1.cpqlINR - c2.cpqlINR).toFixed(2)),
      cplDeltaINR: parseFloat((c1.cplINR - c2.cplINR).toFixed(2)),
      ctrDeltaPercent: parseFloat((c1.ctrPercent - c2.ctrPercent).toFixed(2)),
      roasDelta: parseFloat((c1.roas - c2.roas).toFixed(2)),
      moreEfficientCampaign: c1.cpqlINR <= c2.cpqlINR ? c1.name : c2.name
    };

    return {
      success: true,
      dataMode: 'DEMO',
      source: 'SYNTHETIC_SAMPLE_DATA',
      liveMetaData: false,
      tenantId,
      comparedCount: targetCampaigns.length,
      campaigns: targetCampaigns,
      headToHeadComparison: {
        campaignA: c1.name,
        campaignB: c2.name,
        deltas,
        recommendation: `Allocate incremental budget to '${deltas.moreEfficientCampaign}' for maximum qualified lead yield.`
      }
    };
  }

  /**
   * Retargeting Automation: Lists active retargeting workflows.
   */
  getRetargetingWorkflows(tenantId = 'smeram') {
    const list = this.retargetingWorkflows[tenantId.toLowerCase()] || [];
    return {
      success: true,
      dataMode: 'DEMO',
      source: 'IN_MEMORY_SAMPLE_CONFIGURATION',
      liveMetaData: false,
      tenantId,
      count: list.length,
      workflows: list
    };
  }

  /**
   * Retargeting Automation: Configures or creates a new automated retargeting workflow.
   */
  createRetargetingWorkflow(tenantId = 'smeram', payload = {}) {
    const tenant = tenantId.toLowerCase();
    if (!this.retargetingWorkflows[tenant]) {
      this.retargetingWorkflows[tenant] = [];
    }

    const newWorkflow = {
      id: payload.id || `rtg-${tenant}-${Date.now().toString(36)}`,
      name: payload.name || 'Automated Audience Retargeting Rule',
      trigger: payload.trigger || 'FORM_DROP_OFF',
      lookbackDays: parseInt(payload.lookbackDays, 10) || 14,
      adCreative: payload.adCreative || 'Default Evergreen Direct Response Creative',
      budgetAllocationINR: parseFloat(payload.budgetAllocationINR) || 250,
      status: payload.status || 'ACTIVE',
      audienceSize: payload.audienceSize || Math.floor(Math.random() * 2000 + 800),
      exclusions: payload.exclusions || ['PURCHASED_CUSTOMERS', 'WON_LEADS'],
      createdAt: new Date().toISOString()
    };

    this.retargetingWorkflows[tenant].push(newWorkflow);

    return {
      success: true,
      dataMode: 'DEMO',
      source: 'SYNTHETIC_SAMPLE_DATA',
      liveMetaData: false,
      tenantId,
      message: 'Demo workflow saved in process memory. It has not been synchronized with Meta.',
      workflow: newWorkflow
    };
  }

  /**
   * White-Label Agency Branding: Get config.
   */
  getBrandingConfig(tenantId = 'smeram') {
    const config = this.whiteLabelConfigs[tenantId.toLowerCase()] || this.whiteLabelConfigs.smeram;
    return {
      success: true,
      dataMode: 'DEMO',
      source: 'SYNTHETIC_SAMPLE_DATA',
      liveMetaData: false,
      tenantId,
      branding: config
    };
  }

  /**
   * White-Label Agency Branding: Update config.
   */
  updateBrandingConfig(tenantId = 'smeram', updates = {}) {
    const tenant = tenantId.toLowerCase();
    if (!this.whiteLabelConfigs[tenant]) {
      this.whiteLabelConfigs[tenant] = { tenantId: tenant };
    }

    Object.assign(this.whiteLabelConfigs[tenant], updates);

    return {
      success: true,
      dataMode: 'DEMO',
      source: 'IN_MEMORY_SAMPLE_CONFIGURATION',
      liveMetaData: false,
      tenantId,
      message: 'White-label agency branding updated successfully.',
      branding: this.whiteLabelConfigs[tenant]
    };
  }

  /**
   * Export Engine: Exports report as CSV or Formatted Report structure.
   */
  generateExport(tenantId = 'smeram', format = 'csv') {
    const summary = this.getExecutiveSummary(tenantId);
    const branding = this.getBrandingConfig(tenantId).branding;

    if (format.toLowerCase() === 'csv') {
      const header = 'Campaign ID,Campaign Name,Objective,Amount Spent (INR),Impressions,Reach,Frequency,Link Clicks,CTR (%),CPC (INR),CPM (INR),Total Leads,CPL (INR),Qualified Leads,CPQL (INR),Qualification Rate (%),Revenue (INR),ROAS\n';
      const rows = summary.campaigns.map(c => 
        `"${c.id}","${c.name}","${c.objective}",${c.amountSpentINR},${c.impressions},${c.reach},${c.frequency},${c.linkClicks},${c.ctrPercent},${c.cpcINR},${c.cpmINR},${c.totalLeads},${c.cplINR},${c.qualifiedLeads},${c.cpqlINR},${c.leadQualificationRatePercent},${c.revenueINR},${c.roas}`
      ).join('\n');

      return {
        format: 'csv',
        dataMode: 'DEMO',
        source: 'SYNTHETIC_SAMPLE_DATA',
        filename: `${tenantId}-meta-performance-demo-${new Date().toISOString().slice(0, 10)}.csv`,
        contentType: 'text/csv',
        content: `# DATA MODE: DEMO - SYNTHETIC SAMPLE DATA; NOT LIVE META RESULTS\n${header}${rows}`
      };
    } else if (format.toLowerCase() === 'pdf-summary') {
      // Deterministic structured representation for print/PDF rendering
      return {
        format: 'pdf-summary',
        dataMode: 'DEMO',
        source: 'SYNTHETIC_SAMPLE_DATA',
        liveMetaData: false,
        tenantId,
        branding,
        metaReportTitle: branding.reportHeader,
        generatedAt: new Date().toISOString(),
        kpiSummary: summary.kpis,
        differentiator: summary.keyDifferentiator,
        campaigns: summary.campaigns,
        activeWorkflows: this.getRetargetingWorkflows(tenantId).workflows
      };
    } else {
      return {
        format: 'json',
        dataMode: summary.dataMode,
        source: summary.source,
        data: summary
      };
    }
  }
}

module.exports = new EnterpriseAnalyticsEngine();
