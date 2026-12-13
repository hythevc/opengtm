package copilot

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"

	"github.com/debpalash/OpenGTM/apps/backend-go/internal/outreachdraft"
	"github.com/debpalash/OpenGTM/apps/backend-go/internal/outreachstore"
	"github.com/debpalash/OpenGTM/apps/backend-go/internal/wbcrud"
)

// This file ports suggest_outreach and draft_grounded_outreach (plan 15 WP-COPILOT-TOOLS). Both only produce
// text: suggest_outreach returns a template message, draft_grounded_outreach persists a draft row through
// internal/outreachdraft. Neither can send, enqueue or schedule mail.

// icpValueProposition is the SourceContacts offer that suggest_outreach describes.
const icpValueProposition = "SourceContacts researches named buyer contacts at the accounts you choose, " +
	"with job title, LinkedIn profile, work email and email status, " +
	"and a person checks each pack before it reaches you"

func (t *Turn) suggestOutreach(ctx context.Context, a map[string]any) (string, bool, error) {
	raw, present := a["lead_id"]
	if !present {
		return keyErr("suggest_outreach", "lead_id"), true, nil
	}
	id, ok := asInt64(raw)
	if !ok {
		return errLeadNotFound, true, nil // Python looked a non-integer id up and found nothing
	}
	var res string
	err := t.inTx(ctx, func(tx pgx.Tx) error {
		lead, err := leadByID(ctx, tx, id)
		if err != nil {
			return err
		}
		if lead == nil {
			res = errLeadNotFound
			return nil
		}
		contact := sval(lead.ContactPerson)
		if contact == "" {
			contact = "there"
		}
		spec := sval(lead.Specialization)
		if spec == "" {
			spec = "your industry"
		}
		company := lead.Company
		msg := wbcrud.NewObj()
		channel, present := a["channel"]
		if !present {
			channel = "email"
		}
		if channel == "email" {
			in := ""
			if c := sval(lead.City); c != "" {
				in = " in " + c
			}
			to := sval(lead.Email)
			if to == "" {
				to = "(email not found — enrich this lead first)"
			}
			msg.Set("subject", "Buyer contacts for "+company+"'s target accounts")
			msg.Set("body", "Hi "+contact+",\n\n"+
				"I noticed "+company+" works in "+spec+in+". "+
				"Teams like yours often know which accounts they want to reach "+
				"but have no one to research the right people there.\n\n"+
				icpValueProposition+".\n\n"+
				"Would you be open to a short call this week?\n\n"+
				"Best regards")
			msg.Set("channel", "email")
			msg.Set("to", to)
		} else {
			profile := sval(lead.LinkedinURL)
			if profile == "" {
				profile = "(LinkedIn not found — enrich first)"
			}
			msg.Set("body", "Hi "+contact+", I came across "+company+"'s profile and your work in "+spec+". "+
				icpValueProposition+". "+
				"Would you be open to connecting?")
			msg.Set("channel", "linkedin")
			msg.Set("profile", profile)
		}
		o := wbcrud.NewObj()
		o.Set("outreach", msg)
		o.Set("lead", company)
		res, err = objJSON(o)
		return err
	})
	return res, err == nil, err
}

func draftRefusal(msg string, flags []any) (string, bool, error) {
	o := wbcrud.NewObj()
	o.Set("ok", false)
	o.Set("persisted", false)
	o.Set("error", msg)
	if flags != nil {
		o.Set("contact_flags", flags)
		o.Set("send_performed", false)
	}
	s, err := objJSON(o)
	return s, err == nil, err
}

func (t *Turn) draftGroundedOutreach(ctx context.Context, a map[string]any) (string, bool, error) {
	convID := stripOr(a["conversation_id"], "")
	sourceActionID := stripOr(a["source_action_id"], "")
	found, history, err := t.conversation(ctx, convID)
	if err != nil {
		return "", false, err
	}
	if !found {
		return draftRefusal("Conversation not found", nil)
	}
	source, ok := byActionOrdered(history, "enrich_people_contacts", sourceActionID)
	if !ok {
		return draftRefusal("Saved contact enrichment result not found", nil)
	}
	allowRisky := false
	if v, present := a["allow_risky"]; present {
		allowRisky = pyTruthy(v)
	}
	var out string
	var created *wbcrud.Obj
	err = t.inTx(ctx, func(tx pgx.Tx) error {
		created = nil
		suppressed := map[string]bool{}
		for _, e := range outreachdraft.Emails(source) {
			s, err := outreachstore.IsSuppressed(ctx, tx, t.WS, e)
			if err != nil {
				return err
			}
			suppressed[e] = s
		}
		rec, err := outreachdraft.Create(ctx, tx, outreachdraft.Request{
			WorkspaceID: t.WS, ConversationID: convID, SourceActionID: sourceActionID,
			RequestedPersonID: strOr(a["person_id"], ""), AllowRisky: allowRisky,
			IdempotencyKey: strOr(a["idempotency_key"], ""), Source: source,
			Suppressed: func(e string) bool { return suppressed[e] }, NewID: t.draftID(),
		})
		var derr *outreachdraft.Error
		if errors.As(err, &derr) {
			out, _, err = draftRefusal(derr.Msg, derr.Flags)
			return err
		}
		if err != nil {
			return err
		}
		if reused, _ := rec.Get("reused"); reused == false {
			created = rec
		}
		out, err = objJSON(rec)
		return err
	})
	if err == nil && created != nil && t.Engine != nil && t.Engine.DraftCreated != nil {
		str := func(k string) string { v, _ := created.Get(k); s, _ := v.(string); return s }
		t.Engine.DraftCreated(t.WS, str("draft_id"), str("person_name"), str("company"))
	}
	return out, err == nil, err
}

// draftID is the draft id source: Engine.NewDraftID in tests, else uuid4.
func (t *Turn) draftID() func() string {
	if t.Engine != nil && t.Engine.NewDraftID != nil {
		return t.Engine.NewDraftID
	}
	return nil
}
