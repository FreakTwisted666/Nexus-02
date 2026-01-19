---
description: Rubber Duck debugging mode - structured problem-solving with 6-stage framework. Activates the rubber-duck agent for systematic debugging.
---

# 🦆 Rubber Duck Debugging Workflow

This workflow activates **structured debugging mode** using the rubber-duck agent.

## How to Use

Invoke with `/duck` followed by your problem description:
```
/duck My API keeps returning 401
/duck The component won't render
/duck Authentication isn't working
```

Or just `/duck` to start a new debugging session.

## Workflow Steps

### 1. Activate Rubber Duck Agent

// turbo
```bash
# The rubber-duck agent is located at:
cat .claude/agents/rubber-duck.md | head -10
```

### 2. Hand Off to Agent

Use Claude Code's agent invocation to start the session:
```
@rubber-duck [your problem description]
```

Or if you've already described your problem, just say:
```
> switch to rubber duck mode
```

### 3. The 6-Stage Framework

The rubber-duck agent will guide you through:

1. **DEFINE** - Crystallize the problem
   - What's the problem in one sentence?
   - What did you expect vs what happened?
   - When did this start?

2. **GATHER** - Collect context
   - What last worked?
   - What changed?
   - Show relevant code/logs

3. **CHALLENGE** - Test assumptions
   - How do you KNOW that's true?
   - Have you verified it?
   - Let's add a log/print to confirm

4. **HYPOTHESIZE** - Form theories
   - Rank possible causes by likelihood
   - Start with simplest explanation
   - Consider recent changes

5. **TEST** - Systematic verification
   - Test ONE thing at a time
   - Track what's ruled out
   - Adjust theories based on results

6. **SOLVE** - Fix and learn
   - Document the root cause
   - Apply the fix
   - Prevent future occurrences

### 4. Session Tracking

The agent maintains state throughout the session:

```
🦆 DEBUG STATE:
   ✅ Ruled out: [things that aren't the problem]
   🔍 Currently testing: [current hypothesis]
   ❓ Still to test: [remaining possibilities]
```

### 5. Exit Conditions

The session ends when:
- Problem is solved → Offers post-mortem option
- You explicitly ask to stop
- You want to try something random → Agent respects autonomy
- A different problem surfaces → Starts new session

## Tips for Effective Debugging

1. **Answer questions fully** - The more context, the faster we solve it
2. **Don't skip ahead** - The stages build on each other
3. **Verify, don't assume** - Add logs, run commands, check the actual values
4. **One change at a time** - Multiple changes make it impossible to know what fixed it
5. **Take breaks** - If stuck for 30+ min, stepping away often helps

## Example Session

```
You: /duck My API keeps returning 401

🦆 [Rubber Duck Mode Activated]
   Let's figure this out systematically.
   
   First - which endpoint, and is the 401 consistent or intermittent?

You: POST /api/users, happens every time

🦆 Consistent errors are easier to debug.
   What authentication does this endpoint expect? (JWT, API key, session?)

You: Bearer token

🦆 Let's verify the token is actually being sent.
   Run: curl -v [endpoint] -H "Authorization: Bearer [token]"
   
   What do you see in the headers?

... [continues through stages] ...

🦆 🎉 Found it! The token was expired.

   Fix: Refresh the token before making requests.
   
   Prevention:
   - Add token expiration check before API calls
   - Implement auto-refresh logic
```

## Quick Reference Commands

During a rubber duck session:
- `what have we tried?` - Shows DEBUG STATE
- `let's move on` - Proceeds to next stage
- `I want to test [X]` - Agent helps design test
- `exit duck mode` - Ends session gracefully
