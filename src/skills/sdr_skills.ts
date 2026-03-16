import { CSVManager } from '../tools/csv_manager.js';
import path from 'path';
import fs from 'fs';

const DATA_DIR = path.resolve('data');

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface Product {
  name: string;
  description: string;
  valueProp: string;
  differentiator?: string;
  pricingModel?: string;
}

export interface Persona {
  title: string;
  description: string;
  painPoints?: string;
  goals?: string;
  objections?: string;
  triggers?: string;
}

export interface PartnerPersona {
  title: string;
  description: string;
  painPoints?: string;
  goals?: string;
  objections?: string;
  triggers?: string;
}

export interface Region {
  name: string;
  definition?: string;
  priority?: number;
  estimatedBusinesses?: number;
}

export interface Business {
  name: string;
  domain: string;
  description: string;
  personaFit?: string;
  signals?: string;
}

export interface Contact {
  businessId?: string;
  partnerId?: string;
  name: string;
  role: string;
  linkedin?: string;
  email?: string;
  notes?: string;
  researchNotes?: string;
}

export interface Partner {
  name: string;
  type: string;
  description: string;
  personaFit?: string;
  website?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  notes?: string;
}

export interface Status {
  name: string;
  description?: string;
  color: string;
  order?: number;
}

// ============================================================================
// SDR SKILL SET
// 
// Data model:
// - product.csv: What you're selling
// - personas.csv: Who you're targeting (buyer personas)
// - partner_personas.csv: Who you're targeting on the partner side
// - regions.csv: Market segments (kept small for git limits)
// - business_statuses.csv: Workflow stages for businesses
// - contact_statuses.csv: Workflow stages for contacts
// - partner_statuses.csv: Workflow stages for partners
// - partner_contact_statuses.csv: Workflow stages for partner-linked contacts
// - regions/{region_id}/businesses.csv: Companies in that region
// - regions/{region_id}/contacts.csv: People at companies in that region
// - regions/{region_id}/partners.csv: Partners in that region
//
// IMPORTANT: Git has file size limits (~50-100MB). Regions should be small
// enough that businesses.csv won't exceed this.
// ============================================================================

export class SDRSkillSet {
  
  // --------------------------------------------------------------------------
  // PRODUCT (What you're selling)
  // --------------------------------------------------------------------------
  
  /**
   * Define what you're selling - the offer/product.
   */
  static setProduct(product: Product): string {
    const file = path.join(DATA_DIR, 'product.csv');
    const id = 'product_' + Date.now().toString();
    
    const record = {
      id,
      name: product.name,
      description: product.description,
      value_prop: product.valueProp,
      differentiator: product.differentiator || '',
      pricing_model: product.pricingModel || '',
      created_at: new Date().toISOString()
    };
    
    // Product is singular - overwrite
    CSVManager.write(file, [record]);
    console.log(`✅ Product defined: ${product.name}`);
    return id;
  }

  /**
   * Get the current product definition
   */
  static getProduct(): any | null {
    const file = path.join(DATA_DIR, 'product.csv');
    const products = CSVManager.read(file);
    return products[0] || null;
  }

  // --------------------------------------------------------------------------
  // PERSONAS (Who you're targeting)
  // --------------------------------------------------------------------------

  /**
   * Add a buyer persona - who you're targeting.
   * You can have multiple personas (e.g., "CTO", "VP Engineering", "Founder")
   */
  static addPersona(persona: Persona): string {
    const file = path.join(DATA_DIR, 'personas.csv');
    const id = 'persona_' + Date.now().toString();
    
    const record = {
      id,
      title: persona.title,
      description: persona.description,
      pain_points: persona.painPoints || '',
      goals: persona.goals || '',
      objections: persona.objections || '',
      triggers: persona.triggers || '',
      created_at: new Date().toISOString()
    };
    
    CSVManager.append(file, record);
    console.log(`✅ Persona added: ${persona.title}`);
    return id;
  }

  /**
   * Get all personas
   */
  static getPersonas(): any[] {
    const file = path.join(DATA_DIR, 'personas.csv');
    return CSVManager.read(file);
  }

  /**
   * Update a persona
   */
  static updatePersona(personaId: string, updates: Partial<Persona>): boolean {
    const file = path.join(DATA_DIR, 'personas.csv');
    const updateData: any = {};
    if (updates.title) updateData.title = updates.title;
    if (updates.description) updateData.description = updates.description;
    if (updates.painPoints) updateData.pain_points = updates.painPoints;
    if (updates.goals) updateData.goals = updates.goals;
    if (updates.objections) updateData.objections = updates.objections;
    if (updates.triggers) updateData.triggers = updates.triggers;
    return CSVManager.update(file, 'id', personaId, updateData);
  }

  // --------------------------------------------------------------------------
  // PARTNER PERSONAS (Who you're targeting for partnerships)
  // --------------------------------------------------------------------------

  /**
   * Add a partner persona - who you're targeting for partnership motions.
   */
  static addPartnerPersona(persona: PartnerPersona): string {
    const file = path.join(DATA_DIR, 'partner_personas.csv');
    const id = 'partner_persona_' + Date.now().toString();

    const record = {
      id,
      title: persona.title,
      description: persona.description,
      pain_points: persona.painPoints || '',
      goals: persona.goals || '',
      objections: persona.objections || '',
      triggers: persona.triggers || '',
      created_at: new Date().toISOString()
    };

    CSVManager.append(file, record);
    console.log(`✅ Partner persona added: ${persona.title}`);
    return id;
  }

  /**
   * Get all partner personas
   */
  static getPartnerPersonas(): any[] {
    const file = path.join(DATA_DIR, 'partner_personas.csv');
    return CSVManager.read(file);
  }

  /**
   * Update a partner persona
   */
  static updatePartnerPersona(personaId: string, updates: Partial<PartnerPersona>): boolean {
    const file = path.join(DATA_DIR, 'partner_personas.csv');
    const updateData: any = {};
    if (updates.title) updateData.title = updates.title;
    if (updates.description) updateData.description = updates.description;
    if (updates.painPoints) updateData.pain_points = updates.painPoints;
    if (updates.goals) updateData.goals = updates.goals;
    if (updates.objections) updateData.objections = updates.objections;
    if (updates.triggers) updateData.triggers = updates.triggers;
    return CSVManager.update(file, 'id', personaId, updateData);
  }

  // --------------------------------------------------------------------------
  // REGIONS (Market segments)
  // --------------------------------------------------------------------------

  /**
   * Add a region/market segment.
   * 
   * IMPORTANT: Keep regions small enough that businesses won't exceed git limits.
   * If you expect >10,000 businesses in a region, consider breaking it down further.
   */
  static addRegion(region: Region): string {
    const file = path.join(DATA_DIR, 'regions.csv');
    const id = 'region_' + Date.now().toString();
    
    // Create region directory structure
    const regionDir = path.join(DATA_DIR, 'regions', id);
    fs.mkdirSync(regionDir, { recursive: true });
    
    // Initialize empty businesses and contacts files
    CSVManager.write(path.join(regionDir, 'businesses.csv'), []);
    CSVManager.write(path.join(regionDir, 'contacts.csv'), []);
    
    const record = {
      id,
      name: region.name,
      definition: region.definition || '',
      priority: region.priority ?? 1,
      estimated_businesses: region.estimatedBusinesses ?? 0,
      status: 'active',
      created_at: new Date().toISOString()
    };
    
    CSVManager.append(file, record);
    console.log(`✅ Region added: ${region.name}`);
    return id;
  }

  /**
   * Get all regions
   */
  static getRegions(): any[] {
    const file = path.join(DATA_DIR, 'regions.csv');
    return CSVManager.read(file);
  }

  /**
   * Update a region
   */
  static updateRegion(regionId: string, updates: Partial<Region & { status: string }>): boolean {
    const file = path.join(DATA_DIR, 'regions.csv');
    const updateData: any = { ...updates };
    if (updates.estimatedBusinesses !== undefined) {
      updateData.estimated_businesses = updates.estimatedBusinesses;
      delete updateData.estimatedBusinesses;
    }
    return CSVManager.update(file, 'id', regionId, updateData);
  }

  // --------------------------------------------------------------------------
  // BUSINESSES (Companies in a region)
  // --------------------------------------------------------------------------

  /**
   * Add a business (target company) to a region.
   */
  static addBusiness(regionId: string, business: Business): string {
    const businessesFile = path.join(DATA_DIR, 'regions', regionId, 'businesses.csv');
    const id = 'biz_' + Date.now().toString() + '_' + Math.random().toString(36).substr(2, 4);
    
    const record = {
      id,
      region_id: regionId,
      name: business.name,
      domain: business.domain,
      description: business.description,
      persona_fit: business.personaFit || '',
      signals: business.signals || '',
      status: 'new',
      created_at: new Date().toISOString()
    };
    
    CSVManager.append(businessesFile, record);
    console.log(`✅ Business added: ${business.name} (${business.domain})`);
    return id;
  }

  /**
   * Get all businesses in a region
   */
  static getBusinesses(regionId: string): any[] {
    const file = path.join(DATA_DIR, 'regions', regionId, 'businesses.csv');
    return CSVManager.read(file);
  }

  /**
   * Update a business
   */
  static updateBusiness(regionId: string, businessId: string, updates: Partial<Business & { status: string }>): boolean {
    const file = path.join(DATA_DIR, 'regions', regionId, 'businesses.csv');
    const updateData: any = { ...updates };
    if (updates.personaFit !== undefined) {
      updateData.persona_fit = updates.personaFit;
      delete updateData.personaFit;
    }
    return CSVManager.update(file, 'id', businessId, updateData);
  }

  /**
   * Get a single business by ID
   */
  static getBusiness(regionId: string, businessId: string): any | null {
    const businesses = this.getBusinesses(regionId);
    return businesses.find(b => b.id === businessId) || null;
  }

  // --------------------------------------------------------------------------
  // CONTACTS (People at businesses in a region)
  // 
  // Contacts are stored per-region (not per-business) for easier querying
  // and visualization. Each contact has a business_id to link them.
  // --------------------------------------------------------------------------

  /**
   * Add a contact at a business.
   * Contacts are stored in a single CSV per region with business_id reference.
   */
  static addContact(regionId: string, contact: Contact): string {
    const contactsFile = path.join(DATA_DIR, 'regions', regionId, 'contacts.csv');
    const id = 'contact_' + Date.now().toString() + '_' + Math.random().toString(36).substr(2, 4);
    
    const record = {
      id,
      business_id: contact.businessId || '',
      partner_id: contact.partnerId || '',
      region_id: regionId,
      name: contact.name,
      role: contact.role,
      linkedin: contact.linkedin || '',
      email: contact.email || '',
      notes: contact.notes || '',
      research_notes: contact.researchNotes || '',
      status: contact.partnerId ? 'partner_identified' : 'identified',
      created_at: new Date().toISOString()
    };
    
    CSVManager.append(contactsFile, record);
    console.log(`✅ Contact added: ${contact.name} (${contact.role})`);
    return id;
  }

  /**
   * Get all contacts in a region
   */
  static getContacts(regionId: string): any[] {
    const file = path.join(DATA_DIR, 'regions', regionId, 'contacts.csv');
    return CSVManager.read(file);
  }

  /**
   * Get contacts for a specific business
   */
  static getContactsForBusiness(regionId: string, businessId: string): any[] {
    const contacts = this.getContacts(regionId);
    return contacts.filter(c => c.business_id === businessId);
  }

  /**
   * Get contacts for a specific partner
   */
  static getContactsForPartner(regionId: string, partnerId: string): any[] {
    const contacts = this.getContacts(regionId);
    return contacts.filter(c => c.partner_id === partnerId);
  }

  /**
   * Update a contact
   */
  static updateContact(regionId: string, contactId: string, updates: Partial<Contact & { status: string }>): boolean {
    const file = path.join(DATA_DIR, 'regions', regionId, 'contacts.csv');
    const updateData: any = { ...updates };
    if (updates.researchNotes !== undefined) {
      updateData.research_notes = updates.researchNotes;
      delete updateData.researchNotes;
    }
    if (updates.businessId !== undefined) {
      updateData.business_id = updates.businessId;
      delete updateData.businessId;
    }
    if (updates.partnerId !== undefined) {
      updateData.partner_id = updates.partnerId;
      delete updateData.partnerId;
    }
    return CSVManager.update(file, 'id', contactId, updateData);
  }

  /**
   * Get a single contact by ID
   */
  static getContact(regionId: string, contactId: string): any | null {
    const contacts = this.getContacts(regionId);
    return contacts.find(c => c.id === contactId) || null;
  }

  // --------------------------------------------------------------------------
  // PARTNERS (Channel partners, integration partners, referral partners)
  //
  // Partners are stored per-region (data/regions/{region_id}/partners.csv),
  // just like businesses and contacts.
  // Businesses link to partners via an optional partner_id field.
  // --------------------------------------------------------------------------

  /**
   * Add a partner to a region
   */
  static addPartner(regionId: string, partner: Partner): string {
    const file = path.join(DATA_DIR, 'regions', regionId, 'partners.csv');
    const id = 'partner_' + Date.now().toString() + '_' + Math.random().toString(36).substr(2, 4);
    
    const record = {
      id,
      region_id: regionId,
      name: partner.name,
      type: partner.type,
      description: partner.description,
      persona_fit: partner.personaFit || '',
      website: partner.website || '',
      contact_name: partner.contactName || '',
      contact_email: partner.contactEmail || '',
      contact_phone: partner.contactPhone || '',
      notes: partner.notes || '',
      status: 'prospect',
      created_at: new Date().toISOString()
    };
    
    CSVManager.append(file, record);
    console.log(`✅ Partner added: ${partner.name}`);
    return id;
  }

  /**
   * Get all partners in a region
   */
  static getPartners(regionId: string): any[] {
    const file = path.join(DATA_DIR, 'regions', regionId, 'partners.csv');
    return CSVManager.read(file);
  }

  /**
   * Get a single partner by ID
   */
  static getPartner(regionId: string, partnerId: string): any | null {
    const partners = this.getPartners(regionId);
    return partners.find(p => p.id === partnerId) || null;
  }

  /**
   * Update a partner
   */
  static updatePartner(regionId: string, partnerId: string, updates: Partial<Partner & { status: string }>): boolean {
    const file = path.join(DATA_DIR, 'regions', regionId, 'partners.csv');
    const updateData: any = { ...updates };
    if (updates.personaFit !== undefined) {
      updateData.persona_fit = updates.personaFit;
      delete updateData.personaFit;
    }
    if (updates.contactName !== undefined) {
      updateData.contact_name = updates.contactName;
      delete updateData.contactName;
    }
    if (updates.contactEmail !== undefined) {
      updateData.contact_email = updates.contactEmail;
      delete updateData.contactEmail;
    }
    if (updates.contactPhone !== undefined) {
      updateData.contact_phone = updates.contactPhone;
      delete updateData.contactPhone;
    }
    return CSVManager.update(file, 'id', partnerId, updateData);
  }

  /**
   * Remove a partner
   */
  static removePartner(regionId: string, partnerId: string): boolean {
    const file = path.join(DATA_DIR, 'regions', regionId, 'partners.csv');
    return CSVManager.delete(file, 'id', partnerId);
  }

  // --------------------------------------------------------------------------
  // STATUSES (Customizable workflow stages)
  // --------------------------------------------------------------------------

  /**
   * Add a business status. Statuses define the stages a business moves through.
   */
  static addBusinessStatus(status: Status): string {
    const file = path.join(DATA_DIR, 'business_statuses.csv');
    const existing = CSVManager.read(file);
    const id = status.name.toLowerCase().replace(/\s+/g, '_');
    
    if (existing.some(s => s.id === id)) {
      console.log(`⚠️ Status "${status.name}" already exists`);
      return id;
    }
    
    const maxOrder = existing.reduce((max, s) => Math.max(max, parseInt(s.order) || 0), 0);
    
    const record = {
      id,
      name: status.name,
      description: status.description || '',
      color: status.color,
      order: status.order ?? maxOrder + 1,
      created_at: new Date().toISOString()
    };
    
    CSVManager.append(file, record);
    console.log(`✅ Business status added: ${status.name}`);
    return id;
  }

  /**
   * Get all business statuses (ordered by their funnel position)
   */
  static getBusinessStatuses(): any[] {
    const file = path.join(DATA_DIR, 'business_statuses.csv');
    return CSVManager.read(file).sort((a, b) => (parseInt(a.order) || 0) - (parseInt(b.order) || 0));
  }

  /**
   * Update a business status
   */
  static updateBusinessStatus(statusId: string, updates: Partial<Status>): boolean {
    const file = path.join(DATA_DIR, 'business_statuses.csv');
    return CSVManager.update(file, 'id', statusId, updates);
  }

  /**
   * Remove a business status
   */
  static removeBusinessStatus(statusId: string): boolean {
    const file = path.join(DATA_DIR, 'business_statuses.csv');
    return CSVManager.delete(file, 'id', statusId);
  }

  /**
   * Add a contact status. Statuses define the stages a contact moves through.
   */
  static addContactStatus(status: Status): string {
    const file = path.join(DATA_DIR, 'contact_statuses.csv');
    const existing = CSVManager.read(file);
    const id = status.name.toLowerCase().replace(/\s+/g, '_');
    
    if (existing.some(s => s.id === id)) {
      console.log(`⚠️ Status "${status.name}" already exists`);
      return id;
    }
    
    const maxOrder = existing.reduce((max, s) => Math.max(max, parseInt(s.order) || 0), 0);
    
    const record = {
      id,
      name: status.name,
      description: status.description || '',
      color: status.color,
      order: status.order ?? maxOrder + 1,
      created_at: new Date().toISOString()
    };
    
    CSVManager.append(file, record);
    console.log(`✅ Contact status added: ${status.name}`);
    return id;
  }

  /**
   * Get all contact statuses (ordered by their funnel position)
   */
  static getContactStatuses(): any[] {
    const file = path.join(DATA_DIR, 'contact_statuses.csv');
    return CSVManager.read(file).sort((a, b) => (parseInt(a.order) || 0) - (parseInt(b.order) || 0));
  }

  /**
   * Update a contact status
   */
  static updateContactStatus(statusId: string, updates: Partial<Status>): boolean {
    const file = path.join(DATA_DIR, 'contact_statuses.csv');
    return CSVManager.update(file, 'id', statusId, updates);
  }

  /**
   * Remove a contact status
   */
  static removeContactStatus(statusId: string): boolean {
    const file = path.join(DATA_DIR, 'contact_statuses.csv');
    return CSVManager.delete(file, 'id', statusId);
  }

  /**
   * Add a partner status. Statuses define the stages a partner moves through.
   */
  static addPartnerStatus(status: Status): string {
    const file = path.join(DATA_DIR, 'partner_statuses.csv');
    const existing = CSVManager.read(file);
    const id = status.name.toLowerCase().replace(/\s+/g, '_');
    
    if (existing.some(s => s.id === id)) {
      console.log(`⚠️ Status "${status.name}" already exists`);
      return id;
    }
    
    const maxOrder = existing.reduce((max, s) => Math.max(max, parseInt(s.order) || 0), 0);
    
    const record = {
      id,
      name: status.name,
      description: status.description || '',
      color: status.color,
      order: status.order ?? maxOrder + 1,
      created_at: new Date().toISOString()
    };
    
    CSVManager.append(file, record);
    console.log(`✅ Partner status added: ${status.name}`);
    return id;
  }

  /**
   * Get all partner statuses (ordered by their position)
   */
  static getPartnerStatuses(): any[] {
    const file = path.join(DATA_DIR, 'partner_statuses.csv');
    return CSVManager.read(file).sort((a, b) => (parseInt(a.order) || 0) - (parseInt(b.order) || 0));
  }

  /**
   * Update a partner status
   */
  static updatePartnerStatus(statusId: string, updates: Partial<Status>): boolean {
    const file = path.join(DATA_DIR, 'partner_statuses.csv');
    return CSVManager.update(file, 'id', statusId, updates);
  }

  /**
   * Remove a partner status
   */
  static removePartnerStatus(statusId: string): boolean {
    const file = path.join(DATA_DIR, 'partner_statuses.csv');
    return CSVManager.delete(file, 'id', statusId);
  }

  /**
   * Add a partner-contact status. Statuses define stages for contacts tied to partners.
   */
  static addPartnerContactStatus(status: Status): string {
    const file = path.join(DATA_DIR, 'partner_contact_statuses.csv');
    const existing = CSVManager.read(file);
    const id = status.name.toLowerCase().replace(/\s+/g, '_');

    if (existing.some(s => s.id === id)) {
      console.log(`⚠️ Status "${status.name}" already exists`);
      return id;
    }

    const maxOrder = existing.reduce((max, s) => Math.max(max, parseInt(s.order) || 0), 0);

    const record = {
      id,
      name: status.name,
      description: status.description || '',
      color: status.color,
      order: status.order ?? maxOrder + 1,
      created_at: new Date().toISOString()
    };

    CSVManager.append(file, record);
    console.log(`✅ Partner contact status added: ${status.name}`);
    return id;
  }

  /**
   * Get all partner-contact statuses (ordered by their position)
   */
  static getPartnerContactStatuses(): any[] {
    const file = path.join(DATA_DIR, 'partner_contact_statuses.csv');
    return CSVManager.read(file).sort((a, b) => (parseInt(a.order) || 0) - (parseInt(b.order) || 0));
  }

  /**
   * Update a partner-contact status
   */
  static updatePartnerContactStatus(statusId: string, updates: Partial<Status>): boolean {
    const file = path.join(DATA_DIR, 'partner_contact_statuses.csv');
    return CSVManager.update(file, 'id', statusId, updates);
  }

  /**
   * Remove a partner-contact status
   */
  static removePartnerContactStatus(statusId: string): boolean {
    const file = path.join(DATA_DIR, 'partner_contact_statuses.csv');
    return CSVManager.delete(file, 'id', statusId);
  }

  /**
   * Suggest default statuses for a new setup.
   */
  static suggestDefaultStatuses(): { businessStatuses: Status[], contactStatuses: Status[], partnerStatuses: Status[], partnerContactStatuses: Status[] } {
    return {
      businessStatuses: [
        { name: 'New', description: 'Business identified but not yet researched', color: '#a5a6ff', order: 1 },
        { name: 'Researched', description: 'Business has been researched and qualified', color: '#7ee787', order: 2 },
        { name: 'Contacted', description: 'Initial outreach sent to contacts', color: '#d29922', order: 3 },
        { name: 'Engaged', description: 'Contact has responded or shown interest', color: '#58a6ff', order: 4 },
        { name: 'Meeting Booked', description: 'Meeting scheduled with contact', color: '#a371f7', order: 5 },
        { name: 'Qualified', description: 'Confirmed as qualified opportunity', color: '#7ee787', order: 6 },
        { name: 'Disqualified', description: 'Not a fit or no longer pursuing', color: '#f88', order: 7 },
        { name: 'Unresponsive', description: 'No response after multiple attempts', color: '#888', order: 8 }
      ],
      contactStatuses: [
        { name: 'Identified', description: 'Contact found and added to list', color: '#a5a6ff', order: 1 },
        { name: 'Researched', description: 'Research completed on contact', color: '#7ee787', order: 2 },
        { name: 'Queued', description: 'Ready for outreach', color: '#d29922', order: 3 },
        { name: 'Contacted', description: 'Initial outreach sent', color: '#d29922', order: 4 },
        { name: 'Follow-up', description: 'Follow-up message sent', color: '#d29922', order: 5 },
        { name: 'Replied', description: 'Contact has responded', color: '#58a6ff', order: 6 },
        { name: 'Interested', description: 'Expressed interest in learning more', color: '#58a6ff', order: 7 },
        { name: 'Meeting Booked', description: 'Meeting scheduled', color: '#a371f7', order: 8 },
        { name: 'Not Interested', description: 'Declined or asked to stop contact', color: '#f88', order: 9 },
        { name: 'Bounced', description: 'Email bounced or invalid contact', color: '#f88', order: 10 },
        { name: 'Unresponsive', description: 'No response after sequence complete', color: '#888', order: 11 }
      ],
      partnerStatuses: [
        { name: 'Prospect', description: 'Potential partner identified', color: '#a5a6ff', order: 1 },
        { name: 'In Discussion', description: 'Active conversations about partnership', color: '#d29922', order: 2 },
        { name: 'Active', description: 'Partnership is live and operational', color: '#7ee787', order: 3 },
        { name: 'Onboarding', description: 'Partner is being onboarded', color: '#58a6ff', order: 4 },
        { name: 'Inactive', description: 'Partnership paused or dormant', color: '#888', order: 5 },
        { name: 'Churned', description: 'Partnership ended', color: '#f88', order: 6 }
      ],
      partnerContactStatuses: [
        { name: 'Partner Identified', description: 'Partner-side contact identified', color: '#a5a6ff', order: 1 },
        { name: 'Partner Researched', description: 'Partner-side contact research complete', color: '#7ee787', order: 2 },
        { name: 'Partner Contacted', description: 'Initial outreach sent to partner contact', color: '#d29922', order: 3 },
        { name: 'Partner Replied', description: 'Partner contact responded', color: '#58a6ff', order: 4 },
        { name: 'Partner Meeting Booked', description: 'Meeting scheduled with partner contact', color: '#a371f7', order: 5 },
        { name: 'Partner Unresponsive', description: 'No response from partner contact after sequence', color: '#888', order: 6 }
      ]
    };
  }

  // --------------------------------------------------------------------------
  // LEGACY COMPATIBILITY
  // These methods maintain backwards compatibility with old "target" naming
  // --------------------------------------------------------------------------

  /** @deprecated Use addBusiness instead */
  static addTarget(regionId: string, target: Business): string {
    return this.addBusiness(regionId, target);
  }

  /** @deprecated Use getBusinesses instead */
  static getTargets(regionId: string): any[] {
    return this.getBusinesses(regionId);
  }

  /** @deprecated Use updateBusiness instead */
  static updateTarget(regionId: string, targetId: string, updates: Partial<Business & { status: string }>): boolean {
    return this.updateBusiness(regionId, targetId, updates);
  }
}
