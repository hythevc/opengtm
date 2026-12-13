package copilot

import (
	"context"
	_ "embed"
	"strconv"
	"strings"

	"github.com/jackc/pgx/v5"

	"github.com/debpalash/OpenGTM/apps/backend-go/internal/leadsread"
)

// prompt.tmpl is services/copilot/prompt.py's f-string with its three holes ({{ICP}}, {{STATS}}, {{OPENUI}}),
// with the first line naming SourceContacts Research (testdata/native_prompt.json pins the bytes).
//
//go:embed prompt.tmpl
var promptTemplate string

// openui_system_prompt.txt is a copy of the repository's data/openui_system_prompt.txt, which Python reads at
// every chat turn from its working directory (/app/data in the image). TestOpenUISpecMatchesData keeps them equal.
//
//go:embed openui_system_prompt.txt
var openUISpec string

// icpText is the SourceContacts ICP block (a constant).
const icpText = "**Value Proposition:** SourceContacts researches named buyer contacts at the accounts a client chooses and delivers them as a CSV pack with job title, LinkedIn profile, work email and email status. A person checks every pack before delivery.\n" +
	"**Target Customers:** B2B sales teams that know which accounts they want to reach but have no one to research them; outbound and lead generation agencies that resell the contacts under their own brand\n" +
	"**Not Offered:** raw contact lists, consumer data, lists for bulk unsolicited email, sending email to the contacts in a pack\n" +
	"**Based In:** United Kingdom"

// PromptStats is the part of get_stats() the prompt reads. Nil means no store (Python's store=None).
type PromptStats struct {
	Total  int64
	ByTier map[string]int64
}

// RenderSystemPrompt is build_system_prompt. err != nil renders "Pipeline stats unavailable".
func RenderSystemPrompt(st *PromptStats, err error) string {
	var stats string
	if err != nil {
		stats = "Pipeline stats unavailable"
	} else {
		if st == nil {
			st = &PromptStats{}
		}
		tier := func(k string) string { return strconv.FormatInt(st.ByTier[k], 10) }
		stats = "**Total Leads:** " + strconv.FormatInt(st.Total, 10) + "\n" +
			"**By Tier:** Hot: " + tier("hot") + ", Warm: " + tier("warm") + ", Cold: " + tier("cold") +
			", Unqualified: " + tier("unqualified")
	}
	return strings.NewReplacer("{{ICP}}", icpText, "{{STATS}}", stats, "{{OPENUI}}", openUISpec).Replace(promptTemplate)
}

// SystemPrompt builds the workspace system prompt from the lead store bound to tx (the
// /internal/copilot/system-prompt RPC). A stats failure is rendered, never returned, like Python.
func SystemPrompt(ctx context.Context, tx pgx.Tx) string {
	s, err := leadsread.Stats(ctx, tx)
	if err != nil {
		return RenderSystemPrompt(nil, err)
	}
	ps := &PromptStats{Total: s.Total, ByTier: map[string]int64{}}
	for _, c := range s.ByTier {
		if !c.Null {
			ps.ByTier[c.Key] = c.N
		}
	}
	return RenderSystemPrompt(ps, nil)
}
