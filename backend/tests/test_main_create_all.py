import importlib
import sys


def _reload_module(name: str):
    if name in sys.modules:
        del sys.modules[name]
    return importlib.import_module(name)


def test_create_all_not_called_by_default(monkeypatch):
    # ensure env var not set
    monkeypatch.delenv("ENABLE_SQL_CREATE_ALL", raising=False)

    # import models and monkeypatch the create_all method
    models = importlib.import_module('backend.models')

    called = {'v': False}

    def fake_create_all(bind=None):
        called['v'] = True

    # patch the metadata.create_all before importing main
    setattr(models.Base.metadata, 'create_all', fake_create_all)

    # import main afresh
    if 'backend.main' in sys.modules:
        del sys.modules['backend.main']
    _reload_module('backend.main')

    assert called['v'] is False


def test_create_all_called_when_enabled(monkeypatch):
    monkeypatch.setenv("ENABLE_SQL_CREATE_ALL", "true")

    models = importlib.import_module('backend.models')

    called = {'v': False}

    def fake_create_all(bind=None):
        called['v'] = True

    setattr(models.Base.metadata, 'create_all', fake_create_all)

    # import main afresh
    if 'backend.main' in sys.modules:
        del sys.modules['backend.main']
    _reload_module('backend.main')

    assert called['v'] is True
