import 'es6-shim';
import PropTypes from 'prop-types';
import React, {useState} from 'react';

const TranslatedTextField = (props) => {
  const {
    updateMenuItem,
    input,
    locales,
    disabled
  } = props

  // The hidden input is rendered by Rails before the component is mounted.
  const [value, setValue] = useState(() => _inputValue())

  function _emptyValue() {
    let emptyValue = {};
    locales.forEach(l => {
      emptyValue[l] = ''
    })
    return emptyValue
  }

  function _inputValue() {
    let val = document.getElementById(input).value;
    if (val == '' || val == null || val == '{}') {
      return _emptyValue();
    }
    return JSON.parse(val);
  }

  function _save(v) {
    document.getElementById(input).value = JSON.stringify(v);
    if(updateMenuItem){
      updateMenuItemsDisabled(v)
    }
  }

  function updateMenuItemsDisabled(v) {
    const emptyValue = _emptyValue()
    let menu_item_item_type_id = document.getElementById('menu_item_item_type_id')
    let menu_item_page_id = document.getElementById('menu_item_page_id')
    if (menu_item_item_type_id) {
      if (JSON.stringify(orderObjectKeys(v)) == JSON.stringify(orderObjectKeys(emptyValue)) || JSON.stringify(orderObjectKeys(v)) === '{}') {
        menu_item_item_type_id.removeAttribute('disabled')
      } else {
        menu_item_item_type_id.setAttribute('disabled', 'disabled')
      }
    }
    if (menu_item_page_id) {
      if (JSON.stringify(orderObjectKeys(v)) == JSON.stringify(orderObjectKeys(emptyValue)) || JSON.stringify(orderObjectKeys(v)) === '{}') {
        menu_item_page_id.removeAttribute('disabled')
      } else {
        menu_item_page_id.setAttribute('disabled', 'disabled')
      }
    }
  }

  function orderObjectKeys(o) {
    return Object.keys(o).sort().reduce(
      (obj, key) => {
        obj[key] = o[key];
        return obj;
      },
      {}
    );
  }

  function _handleChange(e) {
    const locale = e.target.getAttribute('data-locale');
    const newValue = {...value, [locale]: e.target.value};
    setValue(newValue)
    _save(newValue);
  }

  return (
    <div className="translatedTextField">
      {locales.map((locale, i) =>
        (
          <div key={i} className="input-group">
            {locales.length > 1 && <span className="input-group-text">{locale}</span>}
            <input className="form-control" data-locale={locale} type="text" value={value[locale]}
                   onChange={_handleChange} disabled={!!disabled}/>
          </div>
        )
      )}
    </div>
  );
}

TranslatedTextField.propTypes = {
  input: PropTypes.string.isRequired,
  locales: PropTypes.array.isRequired,
}

export default TranslatedTextField;
