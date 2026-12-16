"""Pilotage is a dashboard page and its API (dashboard/, desktop/): it adds nothing to the agent.

The agent plugin loader imports every installed package's __init__.py; this one registers nothing."""


def register(ctx):
    return None
