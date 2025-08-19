
  const region7Data = {
    "Cebu": {
      "Cebu City": ["Barangay 1", "Barangay 2"],
      "Lapu-Lapu City": ["Mactan", "Pajo"],
      "Talisay City": ["Poblacion", "Babag"],
      "Mandaue City": ["Centro", "Mantuyong"],
      "Carcar City": ["Looc", "Cansaga"],
      "Naga City": ["Poblacion", "Tinago"],
      "Municipality Example": ["Barangay A", "Barangay B"]
      // add all municipalities and barangays
    },
    "Bohol": {
      "Tagbilaran City": ["Cogon", "Bunga"],
      "Antequera": ["Barangay 1", "Barangay 2"],
      "Alicia": ["",""],
      "Anda": ["",""],
      "Antequera" : ["",""],
      "Baclayon": ["",""],
      "Balilihan": ["",""],
      "Batuan" : ["",""],
      "Bilar": ["",""],
      "Buenavista": ["",""],
      "Calape": ["",""],
      "Candijay" :["",""],
      "Carmen" :["",""],
      "Catigbian": ["",""],
      "Clarin": ["",""],
      "Corella": ["",""],
      "Cortes": ["",""],
      "Dagohoy": ["",""],
      "Danao": ["",""],
      "Dauis": ["",""],
      "Dimiao": ["",""],
      "Duero": ["",""],
      "Garcia-Hernandez"
      // add all municipalities and barangays
    },
    "Negros Oriental": {
      "Dumaguete City": ["Banilad", "Batinguel"],
      "Bais City": ["Antulang", "Poblacion"]
      // add all municipalities and barangays
    },
    "Siquijor": {
      "Siquijor": ["San Isidro", "Lambog"],
      "Larena": ["Poblacion", "Sabang"]
      // add all municipalities and barangays
    }
  };

  const provinceSelect = document.getElementById("province");
  const municipalitySelect = document.getElementById("municipality");
  const barangaySelect = document.getElementById("barangay");

  // Populate province dropdown
  Object.keys(region7Data).forEach(prov => {
    const option = document.createElement("option");
    option.value = prov;
    option.textContent = prov;
    provinceSelect.appendChild(option);
  });

  provinceSelect.addEventListener("change", () => {
    const province = provinceSelect.value;
    municipalitySelect.innerHTML = '<option value="">-- Select Municipality/City --</option>';
    barangaySelect.innerHTML = '<option value="">-- Select Barangay --</option>';
    barangaySelect.disabled = true;

    if(province){
      Object.keys(region7Data[province]).forEach(mun => {
        const option = document.createElement("option");
        option.value = mun;
        option.textContent = mun;
        municipalitySelect.appendChild(option);
      });
      municipalitySelect.disabled = false;
    } else {
      municipalitySelect.disabled = true;
      barangaySelect.disabled = true;
    }
  });

  municipalitySelect.addEventListener("change", () => {
    const province = provinceSelect.value;
    const municipality = municipalitySelect.value;
    barangaySelect.innerHTML = '<option value="">-- Select Barangay --</option>';
    if(municipality){
      region7Data[province][municipality].forEach(bar => {
        const option = document.createElement("option");
        option.value = bar;
        option.textContent = bar;
        barangaySelect.appendChild(option);
      });
      barangaySelect.disabled = false;
    } else {
      barangaySelect.disabled = true;
    }
  });