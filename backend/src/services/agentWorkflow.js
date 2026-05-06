import { repository } from '../data/repository.js';
import { cleanContactName, extractContactInfo, qualifyLead, summarizeHotLead } from './aiAgent.js';
import { topMatches } from './propertyMatcher.js';
import { sendWhatsApp, alertHumanAgent } from './whatsappService.js';
import { getAvailableSlots, bookViewing, sendEmail, appendLeadToSheet } from './googleService.js';
import { logToCrm } from './crmService.js';
import { calculateBond } from './bondCalculator.js';
import { bookingMessage, followUpMessage, listingsMessage, slotsMessage } from './messageTemplates.js';
import { addHours } from '../utils/ids.js';
import { config } from '../config.js';

async function safeEffect(label, effect) {
  try {
    return await effect();
  } catch (error) {
    console.error(`${label} failed`, error);
    return { ok: false, error: error.message };
  }
}

function mergeLead(existingLead, qualification, message, phone) {
  const mergedName = cleanContactName(qualification.name || existingLead?.name || 'WhatsApp Lead');
  return {
    name: mergedName || existingLead?.name || 'WhatsApp Lead',
    email: qualification.email || existingLead?.email || '',
    phone,
    budget: qualification.budget ?? existingLead?.budget ?? null,
    area: qualification.area || existingLead?.area || '',
    propertyType: qualification.propertyType || existingLead?.propertyType || '',
    bedrooms: qualification.bedrooms ?? existingLead?.bedrooms ?? null,
    timeline: qualification.timeline || existingLead?.timeline || '',
    temperature: qualification.temperature || existingLead?.temperature || 'warm',
    status: qualification.nextAction === 'escalate' ? 'escalated' : 'qualified',
    lastMessage: message,
    summary: qualification.summary || existingLead?.summary || '',
  };
}

function hasCoreQualification(lead) {
  return Boolean(lead.budget && lead.area && lead.propertyType);
}

function isSlotSelection(message = '') {
  return /^\s*[1-3]\s*$/.test(String(message));
}

function selectedSlotIndex(message = '') {
  return Number(String(message).trim()) - 1;
}

function missingContactFields(lead) {
  return [!lead.name || lead.name === 'WhatsApp Lead' ? 'name' : '', !lead.email ? 'email' : ''].filter(Boolean);
}

function contactRequestMessage(lead, slot) {
  const missing = missingContactFields(lead);
  return `Perfect — I can hold ${slot.label} for you. Please send your ${missing.join(' and ')} so I can confirm the viewing and send the calendar invite.`;
}

function isContactLike(message = '') {
  return /@|name|email|gmail|yahoo|outlook|icloud|phone|number/i.test(String(message));
}

function isBookingLike(message = '') {
  return /view|book|slot|available|appointment|schedule|tomorrow|today|yes|sure|ok|okay/i.test(String(message));
}

function isNewSearch(message = '') {
  const text = String(message).toLowerCase();
  const hasRequirements = /\d+\s*(bed|bedroom)|budget|r\s*\d|apartment|house|townhouse|studio|flat/i.test(text);
  const hasArea = /sandton|midrand|fourways|rosebank|centurion|pretoria|cape town|johannesburg|durban/i.test(text);
  const isGenericGreeting = /^(hi|hello|hey|good morning|good afternoon)\s*$/i.test(text.trim());
  return (hasRequirements && hasArea) || isGenericGreeting;
}

function scheduleDemoFollowUps({ lead, booking, property }) {
  if (!config.demoFollowUpsEnabled) {
    console.log('Demo follow-ups disabled', { leadId: lead.id, bookingId: booking.id });
    return;
  }
  setTimeout(() => {
    sendViewingReminder(booking.id).catch((error) => console.error('Demo reminder failed', error.message || error));
  }, 60000);
  setTimeout(() => {
    sendPostViewingFollowUp(booking.id).catch((error) => console.error('Demo post-viewing follow-up failed', error.message || error));
  }, 90000);
  console.log('Demo automation scheduled', { leadId: lead.id, bookingId: booking.id, propertyId: property.id, reminderInSeconds: 60, followUpInSeconds: 90 });
}

function toolLog(step, payload = {}) {
  console.log(`[Agent Tool] ${step}`, payload);
}

async function deliverReply({ lead, reply, matches, sendOutbound }) {
  await repository.addConversation({ leadId: lead.id, direction: 'outbound', body: reply });
  if (sendOutbound) {
    toolLog('twilio.reply.sending', { to: maskPhone(lead.phone), replyLength: reply.length });
    await sendWhatsApp(lead.phone, reply, matches?.[0]?.imageUrl);
    toolLog('twilio.reply.sent', { to: maskPhone(lead.phone) });
  }
}

async function confirmViewingFromState({ lead, property, slot, matches, conversation, sendOutbound }) {
  toolLog('google.calendar.book.start', { leadId: lead.id, propertyId: property.id, slot: slot.label });
  const eventResult = await safeEffect('Google Calendar booking', () => bookViewing({ lead, property, startsAt: slot.startsAt, endsAt: slot.endsAt }));
  const calendarBooked = !eventResult?.error;
  const event = calendarBooked ? eventResult : { id: 'calendar_booking_pending', pending: true };
  toolLog('google.calendar.book.done', { eventId: event.id || 'created', booked: calendarBooked, demo: Boolean(event.demo) });

  toolLog('property.upsert.start', { propertyId: property.id });
  const savedProperty = await repository.upsertProperty(property);
  toolLog('property.upsert.done', { propertyId: savedProperty.id });

  const booking = await repository.createBooking({
    leadId: lead.id,
    propertyId: savedProperty.id,
    startsAt: slot.startsAt,
    endsAt: slot.endsAt,
    calendarEventId: event.id,
    status: 'confirmed',
  });

  const confirmedLead = await repository.updateLead(lead.id, {
    stage: 'confirmed',
    status: 'viewing_booked',
    pendingPropertyId: savedProperty.id,
    selectedSlot: slot,
  });
  const cleanName = cleanContactName(confirmedLead.name);
  const displayName = cleanName && cleanName !== 'WhatsApp Lead' ? cleanName : 'there';
  const calendarInviteLink = typeof event.htmlLink === 'string' && event.htmlLink ? event.htmlLink : '';
  const calendarLine = calendarBooked
    ? `📅 *Calendar invite created* — open it here:\n${calendarInviteLink || 'The event is saved in the calendar.'}`
    : `📅 I've saved the viewing request. The calendar invite will be sent once the agent confirms the slot.`;
  const preliminaryReply = `${bookingMessage(savedProperty, slot)}\n\nHere's what I've done for you, ${displayName}:\n${calendarLine}\n🔔 *Viewing reminder scheduled* — I'll message you before your viewing so you don't forget.\n📋 Your details have been logged and the sales agent has been notified.\n\nAfter the viewing, I'll follow up with a bond estimate and pre-approval link. Looking forward to it!`;
  toolLog('gmail.confirmation.start', { to: confirmedLead.email || 'missing' });
  const emailResult = await safeEffect('Gmail confirmation', () => sendEmail({ to: confirmedLead.email, subject: `Viewing confirmed: ${savedProperty.title}`, body: preliminaryReply }));
  const emailSent = Boolean(confirmedLead.email && !emailResult?.error && !emailResult?.skipped);
  const emailLine = emailSent
    ? `📧 *Confirmation email sent* to ${confirmedLead.email}.`
    : confirmedLead.email
      ? `📧 Email confirmation is prepared for ${confirmedLead.email}. Gmail delivery is not connected in this demo environment.`
      : `📧 I'll send a confirmation email once I have your email address.`;
  const reply = `${bookingMessage(savedProperty, slot)}\n\nHere's what I've done for you, ${displayName}:\n${calendarLine}\n${emailLine}\n🔔 *Viewing reminder scheduled* — I'll message you before your viewing so you don't forget.\n📋 Your details have been logged and the sales agent has been notified.\n\nAfter the viewing, I'll follow up with a bond estimate and pre-approval link. Looking forward to it!`;

  await deliverReply({ lead: confirmedLead, reply, matches: [savedProperty], sendOutbound });
  toolLog('crm.log.start', { leadId: confirmedLead.id, bookingId: booking.id });
  await safeEffect('CRM log', () => logToCrm({ lead: confirmedLead, booking, matches: [savedProperty] }));
  toolLog('google.sheets.append.start', { leadId: confirmedLead.id });
  await safeEffect('Google Sheets append', () => appendLeadToSheet({ lead: confirmedLead, booking }));
  await safeEffect('Human alert', async () => {
    const summary = await summarizeHotLead({ lead: confirmedLead, conversation, matches: [savedProperty] });
    return alertHumanAgent(`Viewing booked:\n${summary}`, { exclude: confirmedLead.phone });
  });
  scheduleDemoFollowUps({ lead: confirmedLead, booking, property: savedProperty });
  return { lead: confirmedLead, reply, matches: [savedProperty], booking };
}

function runBackgroundEffect(label, effect) {
  safeEffect(label, effect).catch((error) => console.error(`${label} failed`, error));
}

export async function handleInboundWhatsApp({ from, body, mediaUrl, sendOutbound = false }) {
  console.log('Workflow started', { from: maskPhone(from), bodyLength: body.length });
  const existingLead = await repository.findLeadByPhone(from);
  const lead = existingLead || await repository.createLead({ phone: from, lastMessage: body });
  await repository.addConversation({ leadId: lead.id, direction: 'inbound', body, mediaUrl });
  const conversation = await repository.listConversations(lead.id);
  const properties = await repository.listProperties();

  const isFreshSearch = isNewSearch(body);
  if (isFreshSearch && existingLead) {
    toolLog('conversation.intent', { intent: 'new_search', stage: lead.stage || 'unknown' });
    await repository.updateLead(lead.id, {
      stage: 'new_lead',
      lastOfferedSlots: [],
      selectedSlot: null,
      pendingPropertyId: '',
      lastMatchedPropertyIds: [],
    });
  }

  if (isSlotSelection(body) && Array.isArray(lead.lastOfferedSlots) && lead.lastOfferedSlots.length && !isFreshSearch) {
    toolLog('conversation.intent', { intent: 'select_slot', stage: lead.stage || 'unknown' });
    const slot = lead.lastOfferedSlots[selectedSlotIndex(body)];
    const property = properties.find((item) => item.id === lead.pendingPropertyId)
      || properties.find((item) => item.id === lead.lastMatchedPropertyIds?.[0])
      || properties[0];
    if (!slot || !property) {
      const reply = 'Sorry, that slot is no longer available. Let me check again — please tell me your area, budget, property type, and when you would like to view.';
      await deliverReply({ lead, reply, matches: [], sendOutbound });
      return { lead, reply, matches: [], qualification: { nextAction: 'qualify' } };
    }
    const patch = { selectedSlot: slot, pendingPropertyId: property.id, stage: 'awaiting_contact_details', status: 'awaiting_contact_details' };
    const selectedLead = await repository.updateLead(lead.id, patch);
    const hasStoredContact = selectedLead.name && selectedLead.name !== 'WhatsApp Lead' && selectedLead.email;
    let reply;
    if (hasStoredContact) {
      reply = `Got it — I have your name as ${cleanContactName(selectedLead.name)} and email as ${selectedLead.email}. Is that still correct? Just reply YES to confirm, or send your updated details.`;
    } else {
      reply = `Perfect — I've pencilled you in for ${slot.label}. Just need your full name and email address to confirm the booking and send the calendar invite.`;
    }
    await deliverReply({ lead: selectedLead, reply, matches: [property], sendOutbound });
    toolLog('conversation.state', { stage: 'awaiting_contact_details', hasStoredContact });
    return { lead: selectedLead, reply, matches: [property], qualification: { nextAction: 'collect_contact_details' } };
  }

  if (Array.isArray(lead.lastOfferedSlots) && lead.lastOfferedSlots.length && isBookingLike(body) && !isFreshSearch && !isSlotSelection(body) && lead.stage !== 'awaiting_contact_details' && lead.stage !== 'booking_ready' && lead.stage !== 'confirmed') {
    toolLog('conversation.intent', { intent: 'booking_follow_up_unclear', stage: lead.stage || 'unknown' });
    const reply = `Here are the available viewing slots I found for you:\n${lead.lastOfferedSlots.map((slot, index) => `${index + 1}. ${slot.label}`).join('\n')}\n\nWhich slot works best? Reply with 1, 2, or 3. If none work, tell me your preferred day/time and I'll ask the agent for alternatives.`;
    await deliverReply({ lead, reply, matches: [], sendOutbound });
    return { lead, reply, matches: [], qualification: { nextAction: 'offer_slots' } };
  }

  if ((lead.stage === 'awaiting_contact_details' || lead.selectedSlot) && !isFreshSearch) {
    const isConfirming = /^(yes|yeah|yep|correct|sure|ok|okay|right|that.s right)$/i.test(body.trim());
    if (isConfirming && lead.name && lead.name !== 'WhatsApp Lead' && lead.email) {
      toolLog('conversation.intent', { intent: 'confirm_stored_contact' });
      const property = properties.find((item) => item.id === lead.pendingPropertyId)
        || properties.find((item) => item.id === lead.lastMatchedPropertyIds?.[0])
        || properties[0];
      return confirmViewingFromState({ lead, property, slot: lead.selectedSlot, matches: [property], conversation, sendOutbound });
    }
    if (isContactLike(body) || /@|name|email|gmail|yahoo/i.test(body) || /^[a-zA-Z][a-zA-Z\s'-]{2,60}$/.test(body.trim())) {
      toolLog('conversation.intent', { intent: 'provide_contact_details' });
      toolLog('llm.contact_extract.start', { leadId: lead.id });
      const contact = await extractContactInfo({ message: body, existingLead: lead, conversation });
      toolLog('llm.contact_extract.done', { hasName: Boolean(contact.name), hasEmail: Boolean(contact.email) });
      const cleanedName = cleanContactName(contact.name || lead.name);
      const contactLead = await repository.updateLead(lead.id, {
        name: cleanedName || lead.name,
        email: contact.email || lead.email,
        stage: (contact.email || lead.email) && cleanedName && cleanedName !== 'WhatsApp Lead' ? 'booking_ready' : 'awaiting_contact_details',
      });
      if (!contactLead.email || !contactLead.name || contactLead.name === 'WhatsApp Lead') {
        const missing = [];
        if (!contactLead.name || contactLead.name === 'WhatsApp Lead') missing.push('your full name');
        if (!contactLead.email) missing.push('your email address');
        const reply = `Thanks! I still need ${missing.join(' and ')} to confirm the viewing.`;
        await deliverReply({ lead: contactLead, reply, matches: [], sendOutbound });
        return { lead: contactLead, reply, matches: [], qualification: { nextAction: 'collect_contact_details' } };
      }
      const property = properties.find((item) => item.id === contactLead.pendingPropertyId)
        || properties.find((item) => item.id === contactLead.lastMatchedPropertyIds?.[0])
        || properties[0];
      return confirmViewingFromState({ lead: contactLead, property, slot: contactLead.selectedSlot, matches: [property], conversation, sendOutbound });
    }
    const reply = `I need your full name and email address to confirm the viewing — what are they?`;
    await deliverReply({ lead, reply, matches: [], sendOutbound });
    return { lead, reply, matches: [], qualification: { nextAction: 'collect_contact_details' } };
  }

  toolLog('llm.qualify.start', { model: 'kimi-k2.6', hasMedia: Boolean(mediaUrl) });
  const qualification = await qualifyLead({ message: body, existingLead: lead, conversation, mediaUrl });
  toolLog('llm.qualify.done', { nextAction: qualification.nextAction, temperature: qualification.temperature });
  const updatedLead = await repository.updateLead(lead.id, mergeLead(lead, qualification, body, from));
  toolLog('property.search.start', { area: updatedLead.area, budget: updatedLead.budget, type: updatedLead.propertyType, bedrooms: updatedLead.bedrooms });
  const matches = topMatches(properties, updatedLead, 3);
  toolLog('property.search.done', { count: matches.length, ids: matches.map((item) => item.id) });

  let reply = qualification.reply;
  let leadForReply = updatedLead;

  const wantsToView = qualification.nextAction === 'offer_slots' || /view|book|slot|available|this week|next week|tomorrow|see/i.test(body);

  if (hasCoreQualification(updatedLead) || matches.length > 0) {
    if (wantsToView) {
      toolLog('google.calendar.slots.start');
      const slots = await getAvailableSlots();
      toolLog('google.calendar.slots.done', { count: slots.length });
      reply = `${listingsMessage(matches)}\n\n${slotsMessage(slots)}`;
      leadForReply = await repository.updateLead(updatedLead.id, {
        stage: 'awaiting_slot_selection',
        lastOfferedSlots: slots,
        lastMatchedPropertyIds: matches.map((item) => item.id),
        pendingPropertyId: matches[0]?.id || '',
      });
    } else {
      reply = `${listingsMessage(matches)}\n\nIf any of these look good, just let me know and I'll check the diary for viewing slots.`;
      leadForReply = await repository.updateLead(updatedLead.id, {
        stage: 'showing_listings',
        lastMatchedPropertyIds: matches.map((item) => item.id),
        pendingPropertyId: matches[0]?.id || '',
      });
    }
  }

  if (qualification.nextAction === 'escalate' || leadForReply.temperature === 'hot') {
    runBackgroundEffect('Human alert', async () => {
      toolLog('human.alert.start', { leadId: leadForReply.id });
      const summary = await summarizeHotLead({ lead: leadForReply, conversation, matches });
      return alertHumanAgent(`Hot property lead:\n${summary}`, { exclude: from });
    });
  }

  await deliverReply({ lead: leadForReply, reply, matches, sendOutbound });
  runBackgroundEffect('CRM log', () => {
    toolLog('crm.log.start', { leadId: leadForReply.id });
    return logToCrm({ lead: leadForReply, conversation, matches });
  });
  runBackgroundEffect('Google Sheets append', () => {
    toolLog('google.sheets.append.start', { leadId: leadForReply.id });
    return appendLeadToSheet({ lead: leadForReply });
  });

  console.log('Workflow completed', { from: maskPhone(from), replyLength: reply.length });
  return { lead: leadForReply, reply, matches, qualification };
}

function maskPhone(value = '') {
  return String(value).replace(/(whatsapp:\+?\d{2})\d+(\d{3})$/, '$1***$2');
}

export async function bookLeadViewing({ leadId, propertyId, startsAt, endsAt }) {
  const lead = await repository.getLead(leadId);
  const properties = await repository.listProperties();
  const property = properties.find((item) => item.id === propertyId) || properties[0];
  if (!lead || !property) throw new Error('Lead or property not found');

  const event = await bookViewing({ lead, property, startsAt, endsAt });
  const booking = await repository.createBooking({
    leadId,
    propertyId: property.id,
    startsAt,
    endsAt,
    calendarEventId: event.id,
    status: 'confirmed',
  });
  const slot = { startsAt, endsAt, label: new Date(startsAt).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' }) };
  const message = bookingMessage(property, slot);
  await repository.addConversation({ leadId, direction: 'outbound', body: message });
  await sendWhatsApp(lead.phone, message, property.imageUrl);
  await sendEmail({ to: lead.email, subject: `Viewing confirmed: ${property.title}`, body: message });
  await logToCrm({ lead, booking, matches: [property] });
  await appendLeadToSheet({ lead, booking });
  return { booking, event, message };
}

export async function sendViewingReminder(bookingId) {
  const bookings = await repository.listBookings();
  const booking = bookings.find((item) => item.id === bookingId);
  if (!booking) throw new Error('Booking not found');
  const lead = await repository.getLead(booking.leadId);
  const properties = await repository.listProperties();
  const property = properties.find((item) => item.id === booking.propertyId);
  const message = `Reminder: your viewing for ${property?.title || 'the property'} is tomorrow at ${new Date(booking.startsAt).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' })}. Reply RESCHEDULE if you need another time.`;
  await repository.addConversation({ leadId: lead.id, direction: 'outbound', body: message });
  await sendWhatsApp(lead.phone, message);
  return { ok: true, message };
}

export async function rescheduleNoShow(bookingId) {
  const bookings = await repository.listBookings();
  const booking = bookings.find((item) => item.id === bookingId);
  if (!booking) throw new Error('Booking not found');
  await repository.updateBooking(bookingId, { status: 'no_show' });
  const lead = await repository.getLead(booking.leadId);
  const slots = await getAvailableSlots();
  const message = `Sorry we missed you at the viewing. I can reschedule you automatically.\n\n${slotsMessage(slots)}`;
  await repository.addConversation({ leadId: lead.id, direction: 'outbound', body: message });
  await sendWhatsApp(lead.phone, message);
  return { ok: true, slots };
}

export async function sendPostViewingFollowUp(bookingId) {
  const bookings = await repository.listBookings();
  const booking = bookings.find((item) => item.id === bookingId);
  if (!booking) throw new Error('Booking not found');
  const lead = await repository.getLead(booking.leadId);
  const properties = await repository.listProperties();
  const property = properties.find((item) => item.id === booking.propertyId);
  const calculation = calculateBond({ price: property?.price || lead.budget, deposit: 0 });
  const message = followUpMessage(calculation);
  await repository.updateBooking(bookingId, { status: 'followed_up', followUpAt: addHours(new Date(), 1).toISOString() });
  await repository.addConversation({ leadId: lead.id, direction: 'outbound', body: message });
  await sendWhatsApp(lead.phone, message);
  return { ok: true, calculation, message };
}
